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

// 应收单主记录
export interface ReceivableRecord {
  receivableNo: string; // 铁路应收单号
  waybills: WaybillDetail[]; // 运单明细列表
  // 铁路运费（税率9%）
  totalReceivableAmountWithTax: number; // 应收含税金额合计
  totalReceivableAmountWithoutTax: number; // 应收未税金额合计
  totalReceivableTaxAmount: number; // 应收税额合计
  // 服务费（税率6%）
  totalServiceFeeAmountWithTax: number; // 服务费应收含税金额合计
  totalServiceFeeAmountWithoutTax: number; // 服务费应收未税金额合计
  totalServiceFeeTaxAmount: number; // 服务费应收税额合计
  createdAt: string;
  updatedAt: string;
}

// 应付单主记录
export interface PaymentRecord {
  id: string;
  paymentNo: string; // 铁路应付单号
  details: PaymentDetail[];
  totalAmountWithTax: number; // 应付含税金额合计
  totalAmountWithoutTax: number; // 应付未税金额合计
  totalTaxAmount: number; // 应付税额合计
  attachments?: Array<{
    id: string;
    name: string;
    data: string; // base64数据
  }>;
  createdAt: string;
  updatedAt: string;
  // 应收计算数据（多个应收单）
  receivableRecords?: ReceivableRecord[];
}

// 运单明细（子记录）
export interface WaybillDetail {
  id: string;
  waybillNo: string; // 运单号
  settlementQuantity: number; // 结算数量
  // 铁路运费（税率9%）
  receivableAmountWithTax: number; // 应收含税金额
  receivableAmountWithoutTax: number; // 应收未税金额
  receivableTaxAmount: number; // 应收税额
  // 服务费（税率6%）
  serviceFeeAmountWithTax: number; // 服务费应收含税金额
  serviceFeeAmountWithoutTax: number; // 服务费应收未税金额
  serviceFeeTaxAmount: number; // 服务费应收税额
}

// 新增/编辑表单数据
export interface PaymentFormData {
  paymentNo: string;
  details: Omit<PaymentDetail, 'id'>[];
}

// 应收计算表单数据（支持多个应收单）
export interface ReceivableFormData {
  receivables: Array<{
    receivableNo: string;
    waybills: Array<{
      waybillNo: string;
      settlementQuantity: string;
      // 铁路运费（税率9%）
      receivableAmountWithTax: string;
      receivableAmountWithoutTax: string;
      receivableTaxAmount: string;
      // 服务费（税率6%）
      serviceFeeAmountWithTax: string;
      serviceFeeAmountWithoutTax: string;
      serviceFeeTaxAmount: string;
      isManualEdit?: boolean;
    }>;
  }>;
}
