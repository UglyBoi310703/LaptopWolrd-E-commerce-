/**
 * Vietnam Address Service
 * Fetches Vietnamese administrative divisions (provinces, districts, wards)
 * Using provinces.open-api.vn API
 */

export interface Province {
  code: string;
  name: string;
}

export interface District {
  code: string;
  name: string;
  province_code: string;
}

export interface Ward {
  code: string;
  name: string;
  district_code: string;
}

// Try multiple API sources for reliability
const API_BASE_URL = "https://provinces.open-api.vn/api";
const FALLBACK_API_URL = "https://vn-region-api.vercel.app/api";

// Fallback static data for major provinces (in case API fails)
const FALLBACK_PROVINCES: Province[] = [
  { code: "01", name: "Hà Nội" },
  { code: "79", name: "Hồ Chí Minh" },
  { code: "31", name: "Hải Phòng" },
  { code: "48", name: "Đà Nẵng" },
  { code: "92", name: "Cần Thơ" },
  { code: "30", name: "Hải Dương" },
  { code: "36", name: "Hưng Yên" },
  { code: "35", name: "Hà Nam" },
  { code: "34", name: "Nam Định" },
  { code: "33", name: "Thái Bình" },
  { code: "32", name: "Ninh Bình" },
  { code: "26", name: "Vĩnh Phúc" },
  { code: "27", name: "Bắc Ninh" },
  { code: "15", name: "Điện Biên" },
  { code: "14", name: "Lai Châu" },
  { code: "12", name: "Lào Cai" },
  { code: "10", name: "Yên Bái" },
  { code: "11", name: "Điện Biên" },
  { code: "02", name: "Hà Giang" },
  { code: "04", name: "Cao Bằng" },
  { code: "06", name: "Bắc Kạn" },
  { code: "08", name: "Tuyên Quang" },
  { code: "19", name: "Thái Nguyên" },
  { code: "20", name: "Lạng Sơn" },
  { code: "22", name: "Quảng Ninh" },
  { code: "25", name: "Bắc Giang" },
  { code: "24", name: "Phú Thọ" },
  { code: "17", name: "Hoà Bình" },
  { code: "18", name: "Sơn La" },
  { code: "38", name: "Thanh Hóa" },
  { code: "40", name: "Nghệ An" },
  { code: "42", name: "Hà Tĩnh" },
  { code: "44", name: "Quảng Bình" },
  { code: "45", name: "Quảng Trị" },
  { code: "46", name: "Thừa Thiên Huế" },
  { code: "49", name: "Quảng Nam" },
  { code: "51", name: "Quảng Ngãi" },
  { code: "52", name: "Bình Định" },
  { code: "54", name: "Phú Yên" },
  { code: "56", name: "Khánh Hòa" },
  { code: "58", name: "Ninh Thuận" },
  { code: "60", name: "Bình Thuận" },
  { code: "62", name: "Kon Tum" },
  { code: "64", name: "Gia Lai" },
  { code: "66", name: "Đắk Lắk" },
  { code: "67", name: "Đắk Nông" },
  { code: "68", name: "Lâm Đồng" },
  { code: "70", name: "Bình Phước" },
  { code: "72", name: "Tây Ninh" },
  { code: "74", name: "Bình Dương" },
  { code: "75", name: "Đồng Nai" },
  { code: "77", name: "Bà Rịa - Vũng Tàu" },
  { code: "80", name: "Long An" },
  { code: "82", name: "Tiền Giang" },
  { code: "83", name: "Bến Tre" },
  { code: "84", name: "Trà Vinh" },
  { code: "86", name: "Vĩnh Long" },
  { code: "87", name: "Đồng Tháp" },
  { code: "89", name: "An Giang" },
  { code: "91", name: "Kiên Giang" },
  { code: "93", name: "Hậu Giang" },
  { code: "94", name: "Sóc Trăng" },
  { code: "95", name: "Bạc Liêu" },
  { code: "96", name: "Cà Mau" },
];

export const vietnamAddressService = {
  /**
   * Get all provinces
   * Tries multiple API endpoints for reliability
   */
  getProvinces: async (): Promise<Province[]> => {
    const endpoints = [
      `${API_BASE_URL}/p/`,
      `${API_BASE_URL}/api/p/`,
      `${FALLBACK_API_URL}/provinces`,
    ];

    for (const endpoint of endpoints) {
      try {
        console.log(`Trying endpoint: ${endpoint}`);
        
        // Create timeout controller
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 seconds timeout
        
        const response = await fetch(endpoint, {
          method: "GET",
          headers: {
            "Accept": "application/json",
          },
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          console.warn(`Endpoint ${endpoint} returned status ${response.status}`);
          continue;
        }
        
        const data = await response.json();
        console.log(`Success from ${endpoint}, raw data:`, data);
        
        // Handle different response formats
        let provincesList: any[] = [];
        
        if (Array.isArray(data)) {
          provincesList = data;
        } else if (data?.data && Array.isArray(data.data)) {
          provincesList = data.data;
        } else if (data?.results && Array.isArray(data.results)) {
          provincesList = data.results;
        }
        
        if (provincesList.length === 0) {
          console.warn(`No provinces found in response from ${endpoint}`);
          continue;
        }
        
        const formatted = provincesList.map((item: any) => {
          // Handle different field names
          const code = item.code?.toString() || 
                      item.province_code?.toString() || 
                      item.id?.toString() || 
                      "";
          const name = item.name || item.province_name || "";
          
          return { code, name };
        }).filter((p: Province) => p.code && p.name);
        
        if (formatted.length > 0) {
          console.log(`Successfully loaded ${formatted.length} provinces from ${endpoint}`);
          return formatted;
        }
      } catch (error: any) {
        console.warn(`Error with endpoint ${endpoint}:`, error.message);
        // Continue to next endpoint
        continue;
      }
    }
    
    // If all endpoints failed, use fallback static data
    console.warn("All API endpoints failed, using fallback static data");
    return FALLBACK_PROVINCES;
  },

  /**
   * Get districts by province code
   * GET /p/{province_code}?depth=2 or /d/search/?p={province_code}
   */
  getDistrictsByProvince: async (provinceCode: string): Promise<District[]> => {
    const endpoints = [
      `${API_BASE_URL}/p/${provinceCode}?depth=2`,
      `${API_BASE_URL}/p/${provinceCode}`,
      `${API_BASE_URL}/d/search/?p=${provinceCode}`,
      `${API_BASE_URL}/api/p/${provinceCode}?depth=2`,
    ];

    for (const endpoint of endpoints) {
      try {
        console.log(`Trying districts endpoint: ${endpoint}`);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        
        const response = await fetch(endpoint, {
          method: "GET",
          headers: {
            "Accept": "application/json",
          },
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          console.warn(`Districts endpoint ${endpoint} returned status ${response.status}`);
          continue;
        }
        
        const data = await response.json();
        console.log(`Districts raw data from ${endpoint}:`, JSON.stringify(data, null, 2));
        
        let districtsList: any[] = [];
        
        // provinces.open-api.vn returns province object with districts array when depth=2
        if (data?.districts && Array.isArray(data.districts)) {
          districtsList = data.districts;
        } 
        // If it's just the province object without depth, try to get districts differently
        else if (data && typeof data === 'object' && !Array.isArray(data)) {
          // The API might return districts in a different structure
          if (data.districts) {
            districtsList = Array.isArray(data.districts) ? data.districts : [];
          }
        }
        // If response is directly an array (unlikely but possible)
        else if (Array.isArray(data)) {
          districtsList = data;
        }
        
        console.log(`Extracted districts list:`, districtsList);
        
        if (districtsList.length === 0) {
          console.warn(`No districts found in response from ${endpoint}`);
          continue;
        }
        
        const formatted = districtsList.map((item: any) => {
          const code = item.code?.toString() || item.district_code?.toString() || "";
          const name = item.name || item.district_name || "";
          return {
            code,
            name,
            province_code: provinceCode,
          };
        }).filter((d: District) => d.code && d.name);
        
        console.log(`Formatted districts:`, formatted);
        
        if (formatted.length > 0) {
          console.log(`Successfully loaded ${formatted.length} districts from ${endpoint}`);
          return formatted;
        }
      } catch (error: any) {
        console.warn(`Error with districts endpoint ${endpoint}:`, error.message);
        continue;
      }
    }
    
    // If all endpoints failed, return empty array instead of throwing
    console.error("All districts endpoints failed, returning empty array");
    return [];
  },

  /**
   * Get wards by district code
   * GET /d/{district_code}?depth=2 - returns district with nested wards
   */
  getWardsByDistrict: async (districtCode: string): Promise<Ward[]> => {
    const endpoints = [
      `${API_BASE_URL}/d/${districtCode}?depth=2`,
      `${API_BASE_URL}/d/${districtCode}`,
    ];

    for (const endpoint of endpoints) {
      try {
        console.log(`Trying wards endpoint: ${endpoint}`);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        
        const response = await fetch(endpoint, {
          method: "GET",
          headers: {
            "Accept": "application/json",
          },
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          console.warn(`Wards endpoint ${endpoint} returned status ${response.status}`);
          continue;
        }
        
        const data = await response.json();
        console.log(`Wards raw data from ${endpoint}:`, JSON.stringify(data, null, 2));
        
        let wardsList: any[] = [];
        
        // provinces.open-api.vn returns district object with wards array when depth=2
        if (data?.wards && Array.isArray(data.wards)) {
          wardsList = data.wards;
        }
        // If it's just the district object without depth
        else if (data && typeof data === 'object' && !Array.isArray(data)) {
          if (data.wards) {
            wardsList = Array.isArray(data.wards) ? data.wards : [];
          }
        }
        // If response is directly an array
        else if (Array.isArray(data)) {
          wardsList = data;
        }
        
        console.log(`Extracted wards list:`, wardsList);
        
        if (wardsList.length === 0) {
          console.warn(`No wards found in response from ${endpoint}`);
          continue;
        }
        
        const formatted = wardsList.map((item: any) => {
          const code = item.code?.toString() || item.ward_code?.toString() || "";
          const name = item.name || item.ward_name || "";
          return {
            code,
            name,
            district_code: districtCode,
          };
        }).filter((w: Ward) => w.code && w.name);
        
        console.log(`Formatted wards:`, formatted);
        
        if (formatted.length > 0) {
          console.log(`Successfully loaded ${formatted.length} wards from ${endpoint}`);
          return formatted;
        }
      } catch (error: any) {
        console.warn(`Error with wards endpoint ${endpoint}:`, error.message);
        continue;
      }
    }
    
    // If all endpoints failed, return empty array instead of throwing
    console.error("All wards endpoints failed, returning empty array");
    return [];
  },

  /**
   * Find province by name (fuzzy match)
   */
  findProvinceByName: (provinces: Province[], name: string): Province | undefined => {
    if (!name) return undefined;
    const normalizedName = name.toLowerCase().trim();
    return provinces.find(
      (p) =>
        p.name.toLowerCase() === normalizedName ||
        p.name.toLowerCase().includes(normalizedName) ||
        normalizedName.includes(p.name.toLowerCase())
    );
  },

  /**
   * Find district by name and province code
   */
  findDistrictByName: (
    districts: District[],
    name: string,
    provinceCode?: string
  ): District | undefined => {
    if (!name) return undefined;
    const normalizedName = name.toLowerCase().trim();
    const filtered = provinceCode
      ? districts.filter((d) => d.province_code === provinceCode)
      : districts;
    return filtered.find(
      (d) =>
        d.name.toLowerCase() === normalizedName ||
        d.name.toLowerCase().includes(normalizedName) ||
        normalizedName.includes(d.name.toLowerCase())
    );
  },

  /**
   * Find ward by name and district code
   */
  findWardByName: (wards: Ward[], name: string, districtCode?: string): Ward | undefined => {
    if (!name) return undefined;
    const normalizedName = name.toLowerCase().trim();
    const filtered = districtCode
      ? wards.filter((w) => w.district_code === districtCode)
      : wards;
    return filtered.find(
      (w) =>
        w.name.toLowerCase() === normalizedName ||
        w.name.toLowerCase().includes(normalizedName) ||
        normalizedName.includes(w.name.toLowerCase())
    );
  },
};

