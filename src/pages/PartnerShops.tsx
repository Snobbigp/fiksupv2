import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, MapPin, Star, Phone, Mail, ChevronDown, ChevronUp, Navigation, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

interface ShopRating {
  friendliness: number;
  honesty: number;
  work_quality: number;
  timeliness: number;
}

interface Testimonial {
  id: string;
  comment: string;
  created_at: string;
  overall_rating: number;
}

interface PartnerShop {
  id: string;
  shop_name: string;
  contact_name: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  phone: string | null;
  email: string | null;
  services_offered: string[] | null;
  hours_of_operation: Record<string, string> | null;
  ratings: ShopRating | null;
  rating_count: number;
  testimonials: Testimonial[];
  distance?: number;
}

interface ZipCoordinates {
  lat: number;
  lng: number;
}

// Cache for ZIP code coordinates to avoid repeated API calls
const zipCache = new Map<string, ZipCoordinates>();

const PartnerShops = () => {
  const { user } = useAuth();
  const [shops, setShops] = useState<PartnerShop[]>([]);
  const [loading, setLoading] = useState(false);
  const [zipCode, setZipCode] = useState("");
  const [radius, setRadius] = useState<string>("");
  const [searched, setSearched] = useState(false);
  const [expandedTestimonials, setExpandedTestimonials] = useState<Set<string>>(new Set());
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);

  const toggleTestimonials = (shopId: string) => {
    setExpandedTestimonials(prev => {
      const newSet = new Set(prev);
      if (newSet.has(shopId)) {
        newSet.delete(shopId);
      } else {
        newSet.add(shopId);
      }
      return newSet;
    });
  };

  // Haversine formula to calculate distance between two coordinates
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Fetch coordinates for a ZIP code using free API
  const getZipCoordinates = async (zip: string): Promise<ZipCoordinates | null> => {
    const cleanZip = zip.substring(0, 5);
    
    if (zipCache.has(cleanZip)) {
      return zipCache.get(cleanZip)!;
    }

    try {
      const response = await fetch(`https://api.zippopotam.us/us/${cleanZip}`);
      if (!response.ok) return null;
      
      const data = await response.json();
      if (data.places && data.places.length > 0) {
        const coords = {
          lat: parseFloat(data.places[0].latitude),
          lng: parseFloat(data.places[0].longitude)
        };
        zipCache.set(cleanZip, coords);
        return coords;
      }
      return null;
    } catch {
      return null;
    }
  };

  // Request browser geolocation on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setLocationLoading(false);
        },
        (error) => {
          console.log("Geolocation error:", error.message);
          setLocationError("Location access denied. Enter a ZIP code to search.");
          setLocationLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    } else {
      setLocationError("Geolocation not supported. Enter a ZIP code to search.");
      setLocationLoading(false);
    }
  }, []);

  // Auto-fetch shops when location is obtained
  useEffect(() => {
    if (userLocation && !searched) {
      fetchShopsWithLocation();
    }
  }, [userLocation]);

  const fetchShopsWithLocation = async () => {
    setLoading(true);
    setSearched(true);
    
    try {
      // Fetch all active shops using security definer function (excludes sensitive fields like stripe_customer_id)
      const { data: shopsData, error: shopsError } = await supabase
        .rpc("get_active_shops_for_customers");

      if (shopsError) throw shopsError;

      if (!shopsData || shopsData.length === 0) {
        setShops([]);
        setLoading(false);
        return;
      }

      // Fetch ratings for each shop
      const shopIds = shopsData.map(s => s.id);
      // Use public view to exclude user_id for privacy
      const { data: ratingsData, error: ratingsError } = await supabase
        .from("shop_ratings_public")
        .select("id, shop_id, friendliness, honesty, work_quality, timeliness, cost_value, comment, created_at")
        .in("shop_id", shopIds);

      if (ratingsError) throw ratingsError;

      // Calculate average ratings per shop and collect testimonials
      const ratingsMap = new Map<string, { ratings: ShopRating; count: number; testimonials: Testimonial[] }>();
      
      if (ratingsData) {
        ratingsData.forEach(rating => {
          const existing = ratingsMap.get(rating.shop_id);
          const overallRating = (rating.friendliness + rating.honesty + rating.work_quality + rating.timeliness + rating.cost_value) / 5;
          
          const testimonial: Testimonial | null = rating.comment ? {
            id: rating.id,
            comment: rating.comment,
            created_at: rating.created_at,
            overall_rating: overallRating,
          } : null;

          if (existing) {
            existing.ratings.friendliness += rating.friendliness;
            existing.ratings.honesty += rating.honesty;
            existing.ratings.work_quality += rating.work_quality;
            existing.ratings.timeliness += rating.timeliness;
            existing.count += 1;
            if (testimonial) {
              existing.testimonials.push(testimonial);
            }
          } else {
            ratingsMap.set(rating.shop_id, {
              ratings: {
                friendliness: rating.friendliness,
                honesty: rating.honesty,
                work_quality: rating.work_quality,
                timeliness: rating.timeliness,
              },
              count: 1,
              testimonials: testimonial ? [testimonial] : [],
            });
          }
        });

        // Average out the ratings
        ratingsMap.forEach((value) => {
          value.ratings.friendliness /= value.count;
          value.ratings.honesty /= value.count;
          value.ratings.work_quality /= value.count;
          value.ratings.timeliness /= value.count;
          // Sort testimonials by date (newest first)
          value.testimonials.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        });
      }

      // Calculate distances for each shop
      const shopsWithDistances = await Promise.all(
        shopsData.map(async (shop) => {
          const ratingData = ratingsMap.get(shop.id);
          let distance: number | undefined;

          if (userLocation && shop.zip_code) {
            const shopCoords = await getZipCoordinates(shop.zip_code);
            if (shopCoords) {
              distance = calculateDistance(
                userLocation.lat,
                userLocation.lng,
                shopCoords.lat,
                shopCoords.lng
              );
            }
          }

          return {
            ...shop,
            hours_of_operation: shop.hours_of_operation as Record<string, string> | null,
            ratings: ratingData?.ratings || null,
            rating_count: ratingData?.count || 0,
            testimonials: ratingData?.testimonials || [],
            distance,
          };
        })
      );

      // Sort by distance (closest first), shops without distance go to end
      const sortedShops = shopsWithDistances.sort((a, b) => {
        if (a.distance === undefined && b.distance === undefined) return 0;
        if (a.distance === undefined) return 1;
        if (b.distance === undefined) return -1;
        return a.distance - b.distance;
      });

      setShops(sortedShops);
    } catch (error) {
      console.error("Error fetching shops:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchShops = async () => {
    if (!zipCode || !radius) {
      fetchShopsWithLocation();
      return;
    }

    setLoading(true);
    setSearched(true);
    
    try {
      // Get coordinates for the search ZIP code
      const searchCoords = await getZipCoordinates(zipCode);
      
      // Fetch all active shops using security definer function (excludes sensitive fields like stripe_customer_id)
      const { data: shopsData, error: shopsError } = await supabase
        .rpc("get_active_shops_for_customers");

      if (shopsError) throw shopsError;

      if (!shopsData || shopsData.length === 0) {
        setShops([]);
        setLoading(false);
        return;
      }

      // Calculate distances and filter by radius
      const shopsWithDistances = await Promise.all(
        shopsData.map(async (shop) => {
          let distance: number | undefined;

          if (searchCoords && shop.zip_code) {
            const shopCoords = await getZipCoordinates(shop.zip_code);
            if (shopCoords) {
              distance = calculateDistance(
                searchCoords.lat,
                searchCoords.lng,
                shopCoords.lat,
                shopCoords.lng
              );
            }
          }

          return { ...shop, distance };
        })
      );

      // Filter by radius
      let radiusMax = 20;
      let radiusMin = 0;
      if (radius === "0-5") { radiusMax = 5; radiusMin = 0; }
      else if (radius === "5-10") { radiusMax = 10; radiusMin = 5; }
      else if (radius === "10+") { radiusMax = 20; radiusMin = 10; }

      const filteredShops = shopsWithDistances.filter(shop => {
        if (shop.distance === undefined) return false;
        return shop.distance >= radiusMin && shop.distance <= radiusMax;
      });

      // Fetch ratings for filtered shops
      const shopIds = filteredShops.map(s => s.id);
      // Use public view to exclude user_id for privacy
      const { data: ratingsData, error: ratingsError } = await supabase
        .from("shop_ratings_public")
        .select("id, shop_id, friendliness, honesty, work_quality, timeliness, cost_value, comment, created_at")
        .in("shop_id", shopIds);

      if (ratingsError) throw ratingsError;

      // Calculate average ratings per shop
      const ratingsMap = new Map<string, { ratings: ShopRating; count: number; testimonials: Testimonial[] }>();
      
      if (ratingsData) {
        ratingsData.forEach(rating => {
          const existing = ratingsMap.get(rating.shop_id);
          const overallRating = (rating.friendliness + rating.honesty + rating.work_quality + rating.timeliness + rating.cost_value) / 5;
          
          const testimonial: Testimonial | null = rating.comment ? {
            id: rating.id,
            comment: rating.comment,
            created_at: rating.created_at,
            overall_rating: overallRating,
          } : null;

          if (existing) {
            existing.ratings.friendliness += rating.friendliness;
            existing.ratings.honesty += rating.honesty;
            existing.ratings.work_quality += rating.work_quality;
            existing.ratings.timeliness += rating.timeliness;
            existing.count += 1;
            if (testimonial) {
              existing.testimonials.push(testimonial);
            }
          } else {
            ratingsMap.set(rating.shop_id, {
              ratings: {
                friendliness: rating.friendliness,
                honesty: rating.honesty,
                work_quality: rating.work_quality,
                timeliness: rating.timeliness,
              },
              count: 1,
              testimonials: testimonial ? [testimonial] : [],
            });
          }
        });

        ratingsMap.forEach((value) => {
          value.ratings.friendliness /= value.count;
          value.ratings.honesty /= value.count;
          value.ratings.work_quality /= value.count;
          value.ratings.timeliness /= value.count;
          value.testimonials.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        });
      }

      // Combine and sort
      const shopsWithRatings: PartnerShop[] = filteredShops.map(shop => {
        const ratingData = ratingsMap.get(shop.id);
        return {
          ...shop,
          hours_of_operation: shop.hours_of_operation as Record<string, string> | null,
          ratings: ratingData?.ratings || null,
          rating_count: ratingData?.count || 0,
          testimonials: ratingData?.testimonials || [],
        };
      });

      // Sort by distance
      const sortedShops = shopsWithRatings.sort((a, b) => {
        if (a.distance === undefined && b.distance === undefined) return 0;
        if (a.distance === undefined) return 1;
        if (b.distance === undefined) return -1;
        return a.distance - b.distance;
      });

      setShops(sortedShops);
    } catch (error) {
      console.error("Error fetching shops:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchShops();
  };

  const getOverallRating = (ratings: ShopRating | null): number => {
    if (!ratings) return 0;
    return (ratings.friendliness + ratings.honesty + ratings.work_quality + ratings.timeliness) / 4;
  };

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />);
      } else if (i === fullStars && hasHalfStar) {
        stars.push(<Star key={i} className="h-4 w-4 fill-amber-400/50 text-amber-400" />);
      } else {
        stars.push(<Star key={i} className="h-4 w-4 text-muted-foreground/30" />);
      }
    }
    return stars;
  };

  const RatingBar = ({ label, value }: { label: string; value: number }) => (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-32 text-muted-foreground">{label}</span>
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div 
          className="h-full bg-primary rounded-full transition-all"
          style={{ width: `${(value / 5) * 100}%` }}
        />
      </div>
      <span className="w-8 text-right font-medium">{value.toFixed(1)}</span>
    </div>
  );

  const formatDistance = (distance: number | undefined): string => {
    if (distance === undefined) return "";
    if (distance < 1) return "< 1 mi";
    return `${distance.toFixed(1)} mi`;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header title="Partner Pro's" />

      <main className="container mx-auto px-4 py-8">
        {/* Location Status */}
        {locationLoading && (
          <div className="flex items-center justify-center gap-2 mb-6 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Getting your location...</span>
          </div>
        )}

        {userLocation && !loading && searched && (
          <div className="flex items-center justify-center gap-2 mb-6 text-sm text-muted-foreground">
            <Navigation className="h-4 w-4 text-primary" />
            <span>Showing Partner Pro's near your location</span>
          </div>
        )}

        {/* Search Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              {userLocation ? "Refine Your Search" : "Find Partner Pro's Near You"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {locationError && !userLocation && (
              <p className="text-sm text-amber-600 mb-4">{locationError}</p>
            )}
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
              <Input
                type="text"
                placeholder="ZIP Code"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                maxLength={5}
                pattern="[0-9]*"
                className="w-28"
              />
              <Select value={radius} onValueChange={setRadius}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Select radius" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0-5">0-5 miles</SelectItem>
                  <SelectItem value="5-10">5-10 miles</SelectItem>
                  <SelectItem value="10+">10-20 miles</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" disabled={loading}>
                {loading ? "Searching..." : "Search"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Results Section */}
        {!loading && searched && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">
              {shops.length > 0 
                ? `${shops.length} Partner Pro${shops.length !== 1 ? "'s" : ''} Found`
                : "No Partner Pro's found in this area"}
            </h2>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {shops.map((shop) => (
                <Card key={shop.id} className="overflow-hidden">
                  <CardHeader className="bg-gradient-hero text-primary-foreground pb-4">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{shop.shop_name}</CardTitle>
                      {shop.distance !== undefined && (
                        <Badge variant="secondary" className="bg-white/20 text-white border-0">
                          {formatDistance(shop.distance)}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex">{renderStars(getOverallRating(shop.ratings))}</div>
                      <span className="text-sm opacity-90">
                        {shop.rating_count > 0 
                          ? `(${shop.rating_count} review${shop.rating_count !== 1 ? 's' : ''})`
                          : "(No reviews yet)"}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    {/* Contact info - only visible to logged-in users */}
                    {user && (
                      <>
                        {/* Contact Name */}
                        {shop.contact_name && (
                          <div className="text-sm">
                            <span className="text-muted-foreground">Ask for: </span>
                            <span className="font-medium">{shop.contact_name}</span>
                          </div>
                        )}

                        {/* Location */}
                        {(shop.address || shop.city) && (
                          <div className="flex items-start gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                            <span>
                              {[shop.address, shop.city, shop.state, shop.zip_code]
                                .filter(Boolean)
                                .join(", ")}
                            </span>
                          </div>
                        )}

                        {/* Contact */}
                        {shop.phone && (
                          <div className="flex items-center gap-2 text-sm">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <span>{shop.phone}</span>
                          </div>
                        )}
                        {shop.email && (
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span className="truncate">{shop.email}</span>
                          </div>
                        )}
                      </>
                    )}

                    {/* Prompt to log in if not authenticated */}
                    {!user && (
                      <p className="text-sm text-muted-foreground italic">
                        Log in to see contact details
                      </p>
                    )}

                    {/* Services */}
                    {shop.services_offered && shop.services_offered.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {shop.services_offered.slice(0, 4).map((service) => (
                          <Badge key={service} variant="secondary" className="text-xs">
                            {service}
                          </Badge>
                        ))}
                        {shop.services_offered.length > 4 && (
                          <Badge variant="outline" className="text-xs">
                            +{shop.services_offered.length - 4} more
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Detailed Ratings */}
                    {shop.ratings && (
                      <div className="pt-2 border-t space-y-2">
                        <p className="text-sm font-medium">Ratings Breakdown</p>
                        <RatingBar label="Friendliness" value={shop.ratings.friendliness} />
                        <RatingBar label="Honesty" value={shop.ratings.honesty} />
                        <RatingBar label="Work Quality" value={shop.ratings.work_quality} />
                        <RatingBar label="Timeliness" value={shop.ratings.timeliness} />
                      </div>
                    )}

                    {/* Testimonials Section */}
                    {shop.testimonials.length > 0 && (
                      <div className="pt-2 border-t space-y-2">
                        <button
                          onClick={() => toggleTestimonials(shop.id)}
                          className="flex items-center justify-between w-full text-sm font-medium hover:text-primary transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Star className="h-4 w-4" />
                            Ratings ({shop.testimonials.length})
                          </span>
                          {expandedTestimonials.has(shop.id) ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                        
                        {expandedTestimonials.has(shop.id) && (
                          <div className="space-y-3 mt-2">
                            {shop.testimonials.slice(0, 5).map((testimonial) => (
                              <div key={testimonial.id} className="bg-muted/50 rounded-lg p-3 space-y-1">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1">
                                    {renderStars(testimonial.overall_rating)}
                                  </div>
                                  <span className="text-xs text-muted-foreground">
                                    {format(new Date(testimonial.created_at), "MMM d, yyyy")}
                                  </span>
                                </div>
                                <p className="text-sm text-muted-foreground italic">
                                  "{testimonial.comment}"
                                </p>
                              </div>
                            ))}
                            {shop.testimonials.length > 5 && (
                              <p className="text-xs text-muted-foreground text-center">
                                +{shop.testimonials.length - 5} more reviews
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Info Section - Only show when not searched and not loading location */}
        {!searched && !locationLoading && !userLocation && (
          <div className="text-center py-12">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <MapPin className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Find Fiksup<span className="text-[0.5em] font-normal align-super">™</span> Partner Pro's</h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Enter your ZIP code above to discover trusted automotive repair professionals in your area. 
              All Partner Pro's are verified Fiksup members committed to quality service.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default PartnerShops;
