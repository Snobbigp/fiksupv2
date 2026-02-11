// Shared CORS configuration for edge functions
// This file is for reference - actual implementation is in each edge function

export const getAllowedOrigins = () => {
  // Production domains - add your actual domains here
  const productionDomains = [
    'https://zdpazrgacvpwxdxikchh.lovable.app',
  ];
  
  // Development origins
  const devOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
  ];
  
  return [...productionDomains, ...devOrigins];
};

export const getCorsHeaders = (requestOrigin: string | null) => {
  const allowedOrigins = getAllowedOrigins();
  const origin = requestOrigin && allowedOrigins.includes(requestOrigin) 
    ? requestOrigin 
    : allowedOrigins[0];
    
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Credentials': 'true',
  };
};
