import { SolarDate } from "lunar-date-vn";

export type LunarInfo = {
  day: number;
  month: number;
  year: number;
  leap: boolean;
  label: string;
  holiday: string | null;
  publicHoliday: boolean;
};

const SOLAR_HOLIDAYS: Record<string, { name: string; public?: boolean }> = {
  "01-01": { name: "Tết Dương lịch", public: true },
  "02-03": { name: "Ngày thành lập Đảng CSVN" },
  "03-08": { name: "Quốc tế Phụ nữ" },
  "04-30": { name: "Ngày Giải phóng miền Nam", public: true },
  "05-01": { name: "Quốc tế Lao động", public: true },
  "06-01": { name: "Quốc tế Thiếu nhi" },
  "07-27": { name: "Ngày Thương binh Liệt sĩ" },
  "08-19": { name: "Cách mạng tháng Tám" },
  "09-02": { name: "Quốc khánh", public: true },
  "10-20": { name: "Phụ nữ Việt Nam" },
  "11-20": { name: "Nhà giáo Việt Nam" },
  "12-22": { name: "Thành lập QĐND Việt Nam" },
};

const LUNAR_HOLIDAYS: Record<string, { name: string; public?: boolean }> = {
  "01-01": { name: "Tết Nguyên Đán", public: true },
  "01-02": { name: "Mùng 2 Tết", public: true },
  "01-03": { name: "Mùng 3 Tết", public: true },
  "01-15": { name: "Rằm tháng Giêng" },
  "03-10": { name: "Giỗ Tổ Hùng Vương", public: true },
  "04-15": { name: "Lễ Phật Đản" },
  "07-15": { name: "Lễ Vu Lan" },
  "08-15": { name: "Tết Trung Thu" },
  "12-23": { name: "Ông Công Ông Táo" },
};

const cache = new Map<string, LunarInfo>();

export function getLunarInfo(dateKey: string): LunarInfo {
  const cached = cache.get(dateKey);
  if (cached) return cached;

  const [year, month, day] = dateKey.split("-").map(Number);
  const lunar = new SolarDate(new Date(year, month - 1, day)).toLunarDate();
  if (!lunar) throw new Error(`Không thể đổi ngày âm cho ${dateKey}`);
  const value = lunar.get();
  const solarHoliday = SOLAR_HOLIDAYS[`${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`];
  const lunarHoliday = value.leap_month
    ? undefined
    : LUNAR_HOLIDAYS[`${String(value.month).padStart(2, "0")}-${String(value.day).padStart(2, "0")}`];
  const holiday = solarHoliday ?? lunarHoliday;
  const info: LunarInfo = {
    day: value.day,
    month: value.month,
    year: value.year,
    leap: Boolean(value.leap_month),
    label: value.day === 1 ? `1/${value.month} ÂL` : `${value.day}`,
    holiday: holiday?.name ?? null,
    publicHoliday: Boolean(holiday?.public),
  };
  cache.set(dateKey, info);
  return info;
}
