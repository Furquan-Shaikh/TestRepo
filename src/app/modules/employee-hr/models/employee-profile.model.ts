export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type MaritalStatus = 'SINGLE' | 'MARRIED' | 'DIVORCED' | 'WIDOWED';

export interface BasicDetails {
  firstName: string;
  lastName: string;
  designation: string;
  phoneNumber: string;
  email: string;
  dateOfBirth: string;
  gender: Gender;
  maritalStatus: MaritalStatus;
  bloodGroup: string;
}

export interface AddressDetails {
  houseNumber: string;
  area: string;
  district: string;
  state: string;
  country: string;
  pincode: string;
}

export interface EmergencyContactDetails {
  contactName: string;
  relation: string;
  contactPhoneNumber: string;
}

export interface EducationalDetails {
  highestQualification: string;
  specialization: string;
  university: string;
  passedOutYear: number;
}

export interface CareerDetails {
  skills: string[];
  certifications: string;
  linkedInUrl: string;
  resumeUrl: string;
}

export interface EmployeeProfilePayload {
  basicDetails: BasicDetails;
  addressDetails: AddressDetails;
  emergencyContactDetails: EmergencyContactDetails[];
  educationalDetails: EducationalDetails;
  careerDetails: CareerDetails;
}

export type EditableSection =
  | 'basicDetails'
  | 'addressDetails'
  | 'emergencyContactDetails'
  | 'educationalDetails'
  | 'careerDetails';
