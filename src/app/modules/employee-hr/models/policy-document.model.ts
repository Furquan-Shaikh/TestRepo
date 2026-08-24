export interface PolicyDocument {
  id: string;
  title: string;
  description: string;
  category: string;
  lastUpdated: string;
  downloadUrl: string;
  size: string;
}

export interface GroupedPolicies {
  categoryName: string;
  documents: PolicyDocument[];
}
