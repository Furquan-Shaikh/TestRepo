export type PayrollRunStatus = 'PROCESSED' | 'ON_HOLD' | 'FAILED';

export type TaxRegime = 'OLD' | 'NEW';

export type DeclarationWindowStatus = 'OPEN' | 'LOCKED';

export type InvestmentSection = '80C' | '80D' | 'NPS' | 'HRA' | 'OTHER';

export interface CompensationOverview {
  annualCtc: number;
  currentMonthlyGross: number;
  currentMonthlyNetPay: number;
  nextPayday: string;
}

export interface PayslipRecord {
  id: string;
  month: string;
  year: number;
  grossPay: number;
  totalDeductions: number;
  netPay: number;
  status: PayrollRunStatus;
  generatedOn?: string;
}

export interface StatutoryBankDetails {
  bankName: string;
  accountNumber: string;
  ifsc: string;
  panNumber: string;
  uan: string;
}

export interface InvestmentBreakupItem {
  section: InvestmentSection;
  amount: number;
}

export interface TaxInvestmentSummary {
  taxRegime: TaxRegime;
  declaredInvestments: number;
  estimatedTdsPerMonth: number;
  declarationWindowStatus: DeclarationWindowStatus;
  investmentBreakup?: InvestmentBreakupItem[];
}

export interface PayrollDashboardData {
  compensation: CompensationOverview;
  payslips: PayslipRecord[];
  statutoryBankDetails: StatutoryBankDetails;
  taxSummary: TaxInvestmentSummary;
}
