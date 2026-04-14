export const getUserLocation = async () => {
  try {
    const res = await fetch('http://ip-api.com/json/?fields=status,message,country,countryCode,region,regionName,city,lat,lon,isp,org,as,query');
    const data = await res.json();
    
    if (data.status === 'success') {
      return {
        ip: data.query,
        city: data.city,
        region: data.regionName || data.region,
        country: data.countryCode,
        isp: data.isp || data.org,
      };
    }
    return null;
  } catch (e) {
    console.error("IP geo failed", e);
    return null;
  }
};