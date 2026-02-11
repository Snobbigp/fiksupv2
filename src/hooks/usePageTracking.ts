import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

// Generate or retrieve session ID
const getSessionId = (): string => {
  let sessionId = sessionStorage.getItem('fiksup_session_id');
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    sessionStorage.setItem('fiksup_session_id', sessionId);
  }
  return sessionId;
};

export const usePageTracking = () => {
  const location = useLocation();

  useEffect(() => {
    const trackPageView = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        // Use edge function for geolocation tracking
        await supabase.functions.invoke('track-page-view', {
          body: {
            page_path: location.pathname,
            referrer: document.referrer || null,
            user_agent: navigator.userAgent,
            session_id: getSessionId(),
            user_id: user?.id || null,
          },
        });
      } catch (error) {
        // Silently fail - don't disrupt user experience for analytics
        console.debug('Page tracking error:', error);
      }
    };

    trackPageView();
  }, [location.pathname]);
};
