import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

interface SubscriptionInfo {
  subscribed: boolean;
  subscription_tier: string | null;
  subscription_end: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  roles: AppRole[];
  subscription: SubscriptionInfo | null;
  signUp: (email: string, password: string, fullName: string, role: AppRole, shopName?: string, phone?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  checkSubscription: (currentSession?: Session | null) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);

  const fetchRoles = async (userId: string) => {
    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);
    
    if (data) {
      setRoles(data.map(r => r.role));
    }
  };

  const checkSubscription = async (currentSession?: Session | null) => {
    let sessionToUse = currentSession ?? session;
    
    // Only proceed if we have a session with an access token
    if (!sessionToUse?.access_token) {
      setSubscription(null);
      return;
    }
    
    // Check if session is expired and try to refresh
    const expiresAt = sessionToUse.expires_at;
    const now = Math.floor(Date.now() / 1000);
    
    if (expiresAt && expiresAt < now) {
      console.log('Session expired, attempting refresh...');
      try {
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        if (refreshError || !refreshData.session) {
          console.warn('Could not refresh session:', refreshError?.message);
          setSubscription(null);
          return;
        }
        sessionToUse = refreshData.session;
      } catch (e) {
        console.error('Session refresh failed:', e);
        setSubscription(null);
        return;
      }
    }
    
    try {
      const { data, error } = await supabase.functions.invoke('check-subscription');
      
      if (error) {
        const errorMessage = error.message || '';
        // Handle auth errors silently - don't crash the app
        if (errorMessage.includes('Auth session missing') || errorMessage.includes('Authentication error')) {
          console.warn('Subscription check auth error, clearing subscription state');
          setSubscription(null);
          return;
        }
        console.error('Subscription check error:', error);
        setSubscription(null);
        return;
      }
      setSubscription(data);
    } catch (error) {
      console.error('Error checking subscription:', error);
      setSubscription(null);
    }
  };

  useEffect(() => {
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user ?? null);
        
        if (newSession?.user) {
          setTimeout(() => {
            fetchRoles(newSession.user.id);
            checkSubscription(newSession);
          }, 0);
        } else {
          setRoles([]);
          setSubscription(null);
        }
        
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      
      if (currentSession?.user) {
        fetchRoles(currentSession.user.id);
        checkSubscription(currentSession);
      }
      
      setLoading(false);
    });

    return () => authSubscription.unsubscribe();
  }, []);

  // Refresh subscription periodically (only when session exists)
  useEffect(() => {
    if (!session?.access_token) return;
    
    const interval = setInterval(() => {
      if (session?.access_token) {
        checkSubscription(session);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [session]);

  const signUp = async (email: string, password: string, fullName: string, role: AppRole, shopName?: string, phone?: string) => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { full_name: fullName }
        }
      });

      if (error) return { error };
      if (!data.user) return { error: new Error('User creation failed') };

      // Add user role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ user_id: data.user.id, role });

      if (roleError) return { error: roleError };

      // Update profile with phone if provided
      if (phone) {
        const { error: phoneError } = await supabase
          .from('profiles')
          .update({ phone })
          .eq('id', data.user.id);

        if (phoneError) console.error('Error saving phone:', phoneError);
      }

      // If repair shop, create shop record
      if (role === 'repair_shop' && shopName) {
        const { error: shopError } = await supabase
          .from('repair_shops')
          .insert({ 
            user_id: data.user.id, 
            shop_name: shopName,
            phone: phone || null
          });

        if (shopError) return { error: shopError };
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Sign out error:', error);
      }
    } catch (err) {
      console.error('Sign out exception:', err);
    } finally {
      // Always clear local state even if signOut fails
      setUser(null);
      setSession(null);
      setRoles([]);
      setSubscription(null);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      loading,
      roles,
      subscription,
      signUp,
      signIn,
      signOut,
      checkSubscription,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
