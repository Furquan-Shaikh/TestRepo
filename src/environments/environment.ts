const DEFAULT_BASE_URL = 'http://localhost:8888';
export const environment = {
  production: false,

  // Backward-compatible default for shared/non-auth APIs
  baseUrl: DEFAULT_BASE_URL,

  // ✅ Auth module
  apiUrl: `${DEFAULT_BASE_URL}/auth`,

  // ✅ Client  module
  hrUrl: `${DEFAULT_BASE_URL}/api/hr/signup`,
  hrLoginUrl: `${DEFAULT_BASE_URL}/api/hr/login`,
  clientRegisterUrl: `${DEFAULT_BASE_URL}/api/client/register`,
  clientLoginUrl: `${DEFAULT_BASE_URL}/api/client/login`,

  // ✅ Courses
  courseUrl: `${DEFAULT_BASE_URL}/courses`,
  courseModuleUrl: `${DEFAULT_BASE_URL}/api/course-modules`,
  lessonUrl: `${DEFAULT_BASE_URL}/api/lessons`
};
