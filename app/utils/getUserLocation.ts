export const getUserLocation = async () => {
  try {
    // Try GPS first
    if (navigator.geolocation) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            {
              enableHighAccuracy: true,
              timeout: 5000,
              maximumAge: 0
            }
          );
        });

        const { latitude, longitude } = position.coords;

        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
        );

        const data = await res.json();

        return {
          city: data?.address?.city || data?.address?.town || data?.address?.village,
          region: data?.address?.state,
          country: data?.address?.country,
          lat: latitude,
          lng: longitude,
          type: "GPS"
        };

      } catch (error) {
        console.log("GPS failed, using IP fallback");
      }
    }

    // Fallback to IP
    try {
      const res = await fetch("https://ipapi.co/json/");
      const data = await res.json();

      return {
        city: data.city,
        region: data.region,
        country: data.country_name,
        ip: data.ip,
        type: "IP"
      };

    } catch (error) {
      console.log("IP fallback failed");
    }

    return null;

  } catch (error) {
    console.error("Location error", error);
    return null;
  }
};