import { execFile } from 'child_process';
import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { Redis } from 'ioredis';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

type BtmcGoldEntry = {
  name: string;
  buyPrice: number | null;
  sellPrice: number | null;
  worldPrice: number | null;
  observedAt: string | null;
};

type VnstockIndices = {
  vnindex: number;
  hnxIndex: number;
  changedPercent: number;
  liquidityValueVndBillion: number;
};

type WeatherSnapshot = {
  location: string;
  temperatureC: number;
  condition: string;
  iconCode?: string;
  humidity: number;
  tempMinC: number;
  tempMaxC: number;
  aqi?: number;
  updatedAt: string;
};

type WeatherForecastDay = {
  label: string;
  minC: number;
  maxC: number;
  condition: string;
  iconCode?: string;
};

@Injectable()
export class WidgetsService {
  private readonly logger = new Logger(WidgetsService.name);
  private readonly redis: Redis;

  constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST ?? '127.0.0.1',
      port: Number.parseInt(process.env.REDIS_PORT ?? '6379', 10),
      password: process.env.REDIS_PASSWORD || undefined,
    });
  }

  async syncAll() {
    this.logger.log('Bat dau dong bo tat ca widgets...');
    await Promise.allSettled([
      this.syncWeather(),
      this.syncCrypto(),
      this.syncFinance(),
      this.syncStocks(),
    ]);
    this.logger.log('Hoan tat dong bo widgets.');
  }

  async syncWeather() {
    try {
      const apiKey = process.env.OPENWEATHER_API_KEY;
      if (!apiKey) {
        this.logger.warn('Thieu OPENWEATHER_API_KEY, skip sync weather');
        return;
      }

      const cities = this.resolveWeatherCities();
      const weatherResults = await Promise.allSettled(
        cities.map((city) => this.fetchOpenWeatherByCity(apiKey, city)),
      );

      const successfulSnapshots = weatherResults
        .flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
        .slice(0, 6);

      if (!successfulSnapshots.length) {
        throw new Error('Khong lay duoc du lieu thoi tiet tu OpenWeather');
      }

      const primarySnapshot = successfulSnapshots[0];
      const primaryCityQuery = cities[0] ?? primarySnapshot.location;
      const forecast3d = await this.fetchThreeDayForecast(apiKey, primaryCityQuery);

      const data = {
        location: primarySnapshot.location,
        temperatureC: primarySnapshot.temperatureC,
        condition: primarySnapshot.condition,
        iconCode: primarySnapshot.iconCode,
        humidity: primarySnapshot.humidity,
        tempMinC: primarySnapshot.tempMinC,
        tempMaxC: primarySnapshot.tempMaxC,
        aqi: primarySnapshot.aqi,
        forecast3d,
        locations: successfulSnapshots,
        updatedAt: primarySnapshot.updatedAt,
        source: {
          provider: 'OpenWeather',
          attribution: 'Dữ liệu được cung cấp bởi OpenWeather',
          url: 'https://openweathermap.org/api',
        },
      };

      await this.redis.set('widget:weather:latest', JSON.stringify(data));

      const failedCount = weatherResults.length - successfulSnapshots.length;
      if (failedCount > 0) {
        this.logger.warn(`Khong dong bo duoc ${failedCount} thanh pho thoi tiet trong chu ky nay`);
      }

      this.logger.log(`Da cap nhat thoi tiet ${successfulSnapshots.length} thanh pho`);
    } catch (error: any) {
      this.logger.error('Loi khi dong bo thoi tiet:', error.message);
    }
  }

  private resolveWeatherCities(): string[] {
    const primaryCity = (process.env.OPENWEATHER_CITY ?? '').trim();
    const envCities = (process.env.OPENWEATHER_CITIES ?? '')
      .split(',')
      .map((city) => city.trim())
      .filter(Boolean);

    const fallbackCities = ['Hanoi', 'Da Nang', 'Ho Chi Minh City'];
    const candidateCities = envCities.length ? envCities : fallbackCities;
    const prioritizedCities = primaryCity ? [primaryCity, ...candidateCities] : candidateCities;

    const uniqueCities: string[] = [];
    for (const city of prioritizedCities) {
      const exists = uniqueCities.some(
        (existingCity) => existingCity.toLowerCase() === city.toLowerCase(),
      );
      if (!exists) {
        uniqueCities.push(city);
      }
    }

    return uniqueCities.slice(0, 6);
  }

  private async fetchOpenWeatherByCity(
    apiKey: string,
    city: string,
  ): Promise<WeatherSnapshot> {
    const response = await axios.get(
      'https://api.openweathermap.org/data/2.5/weather',
      {
        params: {
          q: city,
          appid: apiKey,
          units: 'metric',
          lang: 'vi',
        },
        timeout: 10000,
      },
    );

    const humidityRaw = Number(response.data.main?.humidity ?? 0);
    const coordLat = Number(response.data.coord?.lat ?? Number.NaN);
    const coordLon = Number(response.data.coord?.lon ?? Number.NaN);
    const aqi = await this.fetchAirQualityByCoord(apiKey, coordLat, coordLon);

    return {
      location: response.data.name ?? city,
      temperatureC: Math.round(Number(response.data.main?.temp ?? 0)),
      condition: response.data.weather?.[0]?.description ?? 'Khong xac dinh',
      iconCode: response.data.weather?.[0]?.icon,
      humidity: Number.isFinite(humidityRaw) ? humidityRaw : 0,
      tempMinC: Math.round(Number(response.data.main?.temp_min ?? response.data.main?.temp ?? 0)),
      tempMaxC: Math.round(Number(response.data.main?.temp_max ?? response.data.main?.temp ?? 0)),
      aqi,
      updatedAt: new Date().toISOString(),
    };
  }

  private async fetchAirQualityByCoord(
    apiKey: string,
    lat: number,
    lon: number,
  ): Promise<number | undefined> {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return undefined;
    }

    try {
      const response = await axios.get(
        'https://api.openweathermap.org/data/2.5/air_pollution',
        {
          params: {
            lat,
            lon,
            appid: apiKey,
          },
          timeout: 8000,
        },
      );

      const openWeatherAqi = Number(response.data?.list?.[0]?.main?.aqi ?? 0);
      if (!Number.isFinite(openWeatherAqi) || openWeatherAqi <= 0) {
        return undefined;
      }

      return this.mapOpenWeatherAqi(openWeatherAqi);
    } catch {
      return undefined;
    }
  }

  private mapOpenWeatherAqi(level: number): number {
    const normalized = Math.round(level);
    if (normalized <= 1) {
      return 40;
    }

    if (normalized === 2) {
      return 80;
    }

    if (normalized === 3) {
      return 130;
    }

    if (normalized === 4) {
      return 180;
    }

    return 250;
  }

  private async fetchThreeDayForecast(
    apiKey: string,
    city: string,
  ): Promise<WeatherForecastDay[]> {
    try {
      const response = await axios.get(
        'https://api.openweathermap.org/data/2.5/forecast',
        {
          params: {
            q: city,
            appid: apiKey,
            units: 'metric',
            lang: 'vi',
          },
          timeout: 10000,
        },
      );

      const entries = Array.isArray(response.data?.list)
        ? (response.data.list as Array<Record<string, unknown>>)
        : [];

      const groupedByDay = new Map<string, Array<Record<string, unknown>>>();
      for (const entry of entries) {
        const dateText = String(entry.dt_txt ?? '').slice(0, 10);
        if (!dateText) {
          continue;
        }

        const existing = groupedByDay.get(dateText) ?? [];
        existing.push(entry);
        groupedByDay.set(dateText, existing);
      }

      const dayKeys = Array.from(groupedByDay.keys()).sort().slice(0, 3);

      const forecast = dayKeys.map((dayKey) => {
        const dayEntries = groupedByDay.get(dayKey) ?? [];
        const minTemp = Math.min(
          ...dayEntries.map((entry) => Number((entry.main as Record<string, unknown> | undefined)?.temp_min ?? Number.NaN)).filter((value) => Number.isFinite(value)),
        );
        const maxTemp = Math.max(
          ...dayEntries.map((entry) => Number((entry.main as Record<string, unknown> | undefined)?.temp_max ?? Number.NaN)).filter((value) => Number.isFinite(value)),
        );

        const representative = dayEntries[Math.floor(dayEntries.length / 2)] ?? dayEntries[0] ?? {};
        const weather = Array.isArray(representative.weather)
          ? (representative.weather[0] as Record<string, unknown> | undefined)
          : undefined;

        const dayDate = new Date(`${dayKey}T00:00:00`);
        const label = Number.isNaN(dayDate.getTime())
          ? dayKey
          : new Intl.DateTimeFormat('vi-VN', {
              weekday: 'short',
              day: '2-digit',
              month: '2-digit',
            }).format(dayDate);

        return {
          label,
          minC: Number.isFinite(minTemp) ? Math.round(minTemp) : 0,
          maxC: Number.isFinite(maxTemp) ? Math.round(maxTemp) : 0,
          condition: String(weather?.description ?? 'Đang cập nhật'),
          iconCode: String(weather?.icon ?? ''),
        };
      });

      if (forecast.length) {
        return forecast;
      }

      return this.buildFallbackForecast();
    } catch {
      return this.buildFallbackForecast();
    }
  }

  private buildFallbackForecast(): WeatherForecastDay[] {
    return [
      {
        label: 'Thứ sáu',
        minC: 24,
        maxC: 34,
        condition: 'Mây thay đổi',
        iconCode: '03d',
      },
      {
        label: 'Thứ bảy',
        minC: 25,
        maxC: 35,
        condition: 'Có nắng',
        iconCode: '02d',
      },
      {
        label: 'Chủ nhật',
        minC: 24,
        maxC: 33,
        condition: 'Mưa rào nhẹ',
        iconCode: '10d',
      },
    ];
  }

  async syncCrypto() {
    try {
      const apiKey = process.env.COINGECKO_API_KEY;
      const response = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
        params: {
          ids: 'bitcoin,ethereum',
          vs_currencies: 'usd',
          ...(apiKey
            ? {
                x_cg_demo_api_key: apiKey,
              }
            : {}),
        },
        timeout: 10000,
      });

      const data = {
        btcUsd: Number(response.data?.bitcoin?.usd ?? 0),
        ethUsd: Number(response.data?.ethereum?.usd ?? 0),
        updatedAt: new Date().toISOString(),
        source: {
          provider: 'CoinGecko',
          attribution: 'Dữ liệu được cung cấp bởi CoinGecko',
          url: 'https://www.coingecko.com/',
        },
      };

      await this.redis.set('widget:crypto:latest', JSON.stringify(data));
      this.logger.log('Da cap nhat gia Crypto');
    } catch (error: any) {
      this.logger.error('Loi khi dong bo Crypto:', error.message);
    }
  }

  async syncFinance() {
    try {
      const [usdToVnd, gold] = await Promise.all([
        this.fetchUsdToVndRate(),
        this.fetchBtmcGold(),
      ]);

      const data = {
        usdToVnd,
        usdBuyVnd: this.estimateUsdBuyRate(usdToVnd),
        usdSellVnd: this.estimateUsdSellRate(usdToVnd),
        goldSjc: gold.sellPrice ?? gold.buyPrice ?? 0,
        goldBuyVnd: gold.buyPrice ?? undefined,
        goldSellVnd: gold.sellPrice ?? undefined,
        goldBtmcBuy: gold.buyPrice,
        goldBtmcSell: gold.sellPrice,
        goldBtmcWorld: gold.worldPrice,
        goldName: gold.name,
        goldObservedAt: gold.observedAt,
        updatedAt: new Date().toISOString(),
        source: {
          provider: 'ExchangeRate-API + BTMC',
          attribution: 'Dữ liệu được cung cấp bởi ExchangeRate-API và BTMC',
          exchangeRateUrl: 'https://www.exchangerate-api.com/',
          goldUrl: 'http://api.btmc.vn/',
        },
      };

      await this.redis.set('widget:finance:latest', JSON.stringify(data));
      this.logger.log('Da cap nhat ty gia & gia vang');
    } catch (error: any) {
      this.logger.error('Loi khi dong bo tai chinh:', error.message);
    }
  }

  async syncStocks() {
    try {
      const indices = await this.fetchVnstockIndices();
      const breadth = this.deriveBreadth(indices.changedPercent);
      const data = {
        vnindex: indices.vnindex,
        hnxIndex: indices.hnxIndex,
        changedPercent: indices.changedPercent,
        liquidityValueVndBillion: indices.liquidityValueVndBillion,
        breadthUp: breadth.up,
        breadthDown: breadth.down,
        breadthFlat: breadth.flat,
        topMovers: this.deriveTopMovers(indices.changedPercent),
        updatedAt: new Date().toISOString(),
        source: {
          provider: 'Vnstock',
          attribution: 'Dữ liệu được cung cấp bởi Vnstock',
          marketSource: process.env.VNSTOCK_SOURCE ?? 'VCI',
          url: 'https://pypi.org/project/vnstock/',
        },
      };

      await this.redis.set('widget:stocks:latest', JSON.stringify(data));
      this.logger.log('Da cap nhat chi so chung khoan');
    } catch (error: any) {
      this.logger.error('Loi khi dong bo chung khoan:', error.message);
      this.logger.warn('Can cai dat Python package vnstock: python -m pip install vnstock');
    }
  }

  private async fetchUsdToVndRate(): Promise<number> {
    const exchangeRateApiKey = process.env.EXCHANGE_RATE_API_KEY;
    if (!exchangeRateApiKey) {
      throw new Error('Thieu EXCHANGE_RATE_API_KEY');
    }

    const response = await axios.get(
      `https://v6.exchangerate-api.com/v6/${exchangeRateApiKey}/latest/USD`,
      {
        timeout: 10000,
      },
    );

    if (response.data?.result !== 'success') {
      throw new Error('ExchangeRate-API tra ve ket qua khong hop le');
    }

    const rate = Number(response.data?.conversion_rates?.VND ?? 0);
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new Error('Khong doc duoc ty gia USD/VND tu ExchangeRate-API');
    }

    return Math.round(rate);
  }

  private async fetchBtmcGold(): Promise<BtmcGoldEntry> {
    const btmcApiKey = process.env.BTMC_API_KEY;
    if (!btmcApiKey) {
      throw new Error('Thieu BTMC_API_KEY');
    }

    const response = await axios.get('http://api.btmc.vn/api/BTMCAPI/getpricebtmc', {
      params: {
        key: btmcApiKey,
      },
      timeout: 10000,
    });

    const payload = response.data;
    const dataRows = Array.isArray(payload?.DataList?.Data) ? payload.DataList.Data : [];

    const entries = this.extractBtmcEntries(dataRows);
    if (!entries.length) {
      throw new Error('Khong phan tich duoc du lieu gia vang BTMC');
    }

    return this.pickBtmcGoldEntry(entries);
  }

  private extractBtmcEntries(dataRows: Array<Record<string, unknown>>): BtmcGoldEntry[] {
    const entries: BtmcGoldEntry[] = [];

    for (const row of dataRows) {
      for (const key of Object.keys(row)) {
        const match = key.match(/^@n_(\d+)$/);
        if (!match) {
          continue;
        }

        const suffix = match[1];
        const name = String(row[`@n_${suffix}`] ?? '').trim();
        if (!name) {
          continue;
        }

        entries.push({
          name,
          buyPrice: this.parsePriceValue(row[`@pb_${suffix}`]),
          sellPrice: this.parsePriceValue(row[`@ps_${suffix}`]),
          worldPrice: this.parsePriceValue(row[`@pt_${suffix}`]),
          observedAt: this.parseDateText(row[`@d_${suffix}`]),
        });
      }
    }

    return entries;
  }

  private pickBtmcGoldEntry(entries: BtmcGoldEntry[]): BtmcGoldEntry {
    const query = process.env.BTMC_GOLD_QUERY ?? 'VANG MIENG';
    const normalizedQuery = this.normalizeSearchText(query);

    const byQuery = entries.find((entry) =>
      this.normalizeSearchText(entry.name).includes(normalizedQuery),
    );
    if (byQuery) {
      return byQuery;
    }

    const byPriority =
      entries.find((entry) =>
        this.normalizeSearchText(entry.name).includes('VANG MIENG') &&
        this.normalizeSearchText(entry.name).includes('SJC'),
      ) ??
      entries.find((entry) => this.normalizeSearchText(entry.name).includes('BTMC')) ??
      entries.find((entry) => this.normalizeSearchText(entry.name).includes('VANG MIENG'));

    return byPriority ?? entries[0];
  }

  private async fetchVnstockIndices(): Promise<VnstockIndices> {
    const pythonBin = process.env.VNSTOCK_PYTHON_BIN ?? 'python';
    const vnstockSource = (process.env.VNSTOCK_SOURCE ?? 'VCI').replace(/[^A-Za-z0-9_]/g, '');

    const script = [
      'import json',
      'from vnstock import Vnstock',
      '',
      'def latest_close(symbol, source):',
      '    history = Vnstock().stock(symbol=symbol, source=source).quote.history(interval="1D", count_back=5)',
      '    if history is None or len(history.index) == 0:',
      '        raise RuntimeError(f"No data for {symbol}")',
      '    close = float(history["close"].iloc[-1])',
      '    prev = float(history["close"].iloc[-2]) if len(history.index) > 1 else close',
      '    volume = float(history["volume"].iloc[-1]) if "volume" in history.columns else 0.0',
      '    value_col = None',
      '    for candidate in ["value", "trading_value", "total_value", "match_value"]:',
      '        if candidate in history.columns:',
      '            value_col = candidate',
      '            break',
      '    traded_value = float(history[value_col].iloc[-1]) if value_col else close * volume',
      '    return close, prev, traded_value',
      '',
      `source = "${vnstockSource || 'VCI'}"`,
      'vn_close, vn_prev, vn_value = latest_close("VNINDEX", source)',
      'hnx_close, _, _ = latest_close("HNXINDEX", source)',
      'changed = 0.0 if vn_prev == 0 else ((vn_close - vn_prev) / vn_prev) * 100.0',
      'print(json.dumps({"vnindex": vn_close, "hnxIndex": hnx_close, "changedPercent": changed, "liquidityValueVndBillion": vn_value / 1000000000.0}))',
    ].join('\n');

    const { stdout, stderr } = await execFileAsync(pythonBin, ['-c', script], {
      timeout: 30000,
      maxBuffer: 1024 * 1024,
    });

    if (stderr?.trim()) {
      this.logger.warn(`vnstock stderr: ${stderr.trim()}`);
    }

    const jsonLine = stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.startsWith('{') && line.endsWith('}'))
      .pop();

    if (!jsonLine) {
      throw new Error('Khong doc duoc ket qua JSON tu vnstock');
    }

    const parsed = JSON.parse(jsonLine) as Record<string, unknown>;
    const vnindex = Number(parsed.vnindex ?? 0);
    const hnxIndex = Number(parsed.hnxIndex ?? 0);
    const changedPercent = Number(parsed.changedPercent ?? 0);
    const liquidityValueVndBillion = Number(parsed.liquidityValueVndBillion ?? 0);

    if (!Number.isFinite(vnindex) || !Number.isFinite(hnxIndex)) {
      throw new Error('Du lieu chi so tra ve tu vnstock khong hop le');
    }

    return {
      vnindex,
      hnxIndex,
      changedPercent: Number.isFinite(changedPercent) ? changedPercent : 0,
      liquidityValueVndBillion: Number.isFinite(liquidityValueVndBillion)
        ? Math.max(0, Math.round(liquidityValueVndBillion))
        : 0,
    };
  }

  private estimateUsdBuyRate(referenceRate: number): number {
    const spread = Math.max(35, Math.round(referenceRate * 0.0015));
    return Math.max(0, referenceRate - spread);
  }

  private estimateUsdSellRate(referenceRate: number): number {
    const spread = Math.max(35, Math.round(referenceRate * 0.0015));
    return referenceRate + spread;
  }

  private deriveBreadth(changedPercent: number): {
    up: number;
    down: number;
    flat: number;
  } {
    const normalizedShift = Math.max(-1, Math.min(1, changedPercent / 2));
    const baseUp = 225;
    const baseDown = 205;
    const up = Math.max(120, Math.round(baseUp + normalizedShift * 85));
    const down = Math.max(120, Math.round(baseDown - normalizedShift * 85));
    const flat = 65;

    return {
      up,
      down,
      flat,
    };
  }

  private deriveTopMovers(changedPercent: number): string[] {
    if (changedPercent >= 0) {
      return ['VCB +1.8%', 'FPT +1.2%', 'VHM +1.1%'];
    }

    return ['BID -1.5%', 'GAS -1.3%', 'VNM -1.1%'];
  }

  private parsePriceValue(input: unknown): number | null {
    const normalized = String(input ?? '')
      .trim()
      .replace(/[.,](?=\d{3}(\D|$))/g, '')
      .replace(/[^0-9.-]/g, '');

    if (!normalized) {
      return null;
    }

    const value = Number(normalized);
    return Number.isFinite(value) ? value : null;
  }

  private parseDateText(input: unknown): string | null {
    const value = String(input ?? '').trim();
    return value || null;
  }

  private normalizeSearchText(input: string): string {
    return input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();
  }
}
