export interface UserPersonalRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: string;
  maritalStatus: string;
  dateOfBirth: string;

  // ✅ ADD THIS
  designation: string;
}

export interface UserPersonalResponse extends UserPersonalRequest {
  id?: number;
  userId?: number;
}

export interface UserEducationRequest {
  highestQualification: string;
  specialization: string;
  university: string;
  passedOutYear: number;
}

export interface UserEducationResponse extends UserEducationRequest {
  id?: number;
  userId?: number;
}

export interface UserCareerRequest {
  skills: string[];
  certifications: string;
  linkedInUrl: string;
  resumeUrl: string;
}

export interface UserCareerResponse extends UserCareerRequest {
  id?: number;
  userId?: number;
}

export interface UserAddressRequest {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface UserAddressResponse extends UserAddressRequest {
  id?: number;
  userId?: number;
}

export interface UserEmergencyRequest {
  name: string;
  relation: string;
  phone: string;
  alternatePhone?: string;
}

export interface UserEmergencyResponse extends UserEmergencyRequest {
  id?: number;
  userId?: number;
}

export interface UserProfileResponse {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  designation?: string;
  employeeId?: string;
  email?: string;
  

}
