import { environment } from 'src/environments/environment';

interface EnvironmentLike {
  baseUrl?: string;
  apiUrl?: string;
}

const env = environment as EnvironmentLike;

// const isBrowser = typeof window !== 'undefined';

// const isLocalFrontend = isBrowser && /localhost:4200|127\.0\.0\.1:4200/.test(window.location.origin);

// // const isLocalFrontend = false;

// console.log('Is Local Frontend:', isLocalFrontend);
// // In local dev, use Angular dev-server proxy (/api -> localhost:8888)
// // to avoid browser CORS preflight/origin restrictions.
// const shouldUseLocalProxy = isLocalFrontend;

// const resolvedBaseUrl =
//   env.baseUrl ||
//   (env.apiUrl ? String(env.apiUrl).replace(/\/auth$/, '') : 'http://localhost:8888');
//   console.log('Resolved Employee HR API Base URL:', resolvedBaseUrl);


export const EMPLOYEE_HR_BASE_URL = env.baseUrl;
console.log('Employee HR API Base URL from Config:', EMPLOYEE_HR_BASE_URL);

export const EMPLOYEE_HR_ME_BASE_URL = `${EMPLOYEE_HR_BASE_URL}/api/v1/permissions`;
console.log("Employee HR 'Me' API Base URL:", EMPLOYEE_HR_ME_BASE_URL);