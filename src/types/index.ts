// 发票类型枚举
export type InvoiceType = 
  | '增值税普票'
  | '增值税专票'
  | '印花税';

// 应付单明细
export interface PaymentDetail {
  id: string;
  invoiceType: InvoiceType;
  taxRate: number; // 税率（百分比）
  payableAmountWithTax: number; // 应付含税金额
  payableAmountWithoutTax: number; // 应付未税金额
  payableTaxAmount: number; // 应付税额
}

// 应付单主记录
export interface PaymentRecord {
  id: string;
  paymentNo: string; // 铁路应付单号
  details: PaymentDetail[];
  totalAmountWithTax: number; // 应付含税金额合计
  totalAmountWithoutTax: number; // 应付未税金额合计
  totalTaxAmount: number; // 应付税额合计
  createdAt: string;
  updatedAt: string;
}

// 新增/编辑表单数据
export interface PaymentFormData {
  paymentNo: string;
  details: Omit<PaymentDetail, 'id'>[];
}
