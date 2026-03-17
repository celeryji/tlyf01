'use client';

import { useState, useEffect } from 'react';
import { ChevronUp, ChevronDown, Edit2, Trash2, Plus, User, Calculator } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import type { PaymentRecord, PaymentDetail, InvoiceType, ReceivableFormData } from '@/types';

// 模拟初始数据
const initialData: PaymentRecord[] = [
  {
    id: '1',
    paymentNo: 'TYF0022026031600003',
    details: [
      {
        id: '1-1',
        invoiceType: '增值税普票',
        taxRate: 0,
        payableAmountWithTax: 28885.0,
        payableAmountWithoutTax: 28885.0,
        payableTaxAmount: 0.0,
      },
      {
        id: '1-2',
        invoiceType: '增值税专票',
        taxRate: 9,
        payableAmountWithTax: 6437.2,
        payableAmountWithoutTax: 5905.69,
        payableTaxAmount: 531.51,
      },
      {
        id: '1-3',
        invoiceType: '增值税普票',
        taxRate: 0,
        payableAmountWithTax: 1629.6,
        payableAmountWithoutTax: 1629.6,
        payableTaxAmount: 0.0,
      },
      {
        id: '1-4',
        invoiceType: '增值税专票',
        taxRate: 9,
        payableAmountWithTax: 117469.2,
        payableAmountWithoutTax: 10770.2,
        payableTaxAmount: 106699.0,
      },
      {
        id: '1-5',
        invoiceType: '增值税普票',
        taxRate: 0,
        payableAmountWithTax: 32255.8,
        payableAmountWithoutTax: 32255.8,
        payableTaxAmount: 0.0,
      },
      {
        id: '1-6',
        invoiceType: '增值税专票',
        taxRate: 9,
        payableAmountWithTax: 132362.2,
        payableAmountWithoutTax: 121433.6,
        payableTaxAmount: 10928.6,
      },
      {
        id: '1-7',
        invoiceType: '印花税',
        taxRate: 0,
        payableAmountWithTax: 1.7,
        payableAmountWithoutTax: 1.7,
        payableTaxAmount: 0.0,
      },
      {
        id: '1-8',
        invoiceType: '印花税',
        taxRate: 0,
        payableAmountWithTax: 31.8,
        payableAmountWithoutTax: 31.8,
        payableTaxAmount: 0.0,
      },
      {
        id: '1-9',
        invoiceType: '印花税',
        taxRate: 0,
        payableAmountWithTax: 31.8,
        payableAmountWithoutTax: 31.8,
        payableTaxAmount: 0.0,
      },
    ],
    totalAmountWithTax: 319104.3,
    totalAmountWithoutTax: 200945.19,
    totalTaxAmount: 118159.11,
    createdAt: '2026-03-16 10:30:00',
    updatedAt: '2026-03-16 10:30:00',
  },
];

const invoiceTypes: InvoiceType[] = ['增值税普票', '增值税专票', '印花税'];
const taxRates = [0, 6, 9, 13];

export default function RailwayPaymentManagement() {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>(() => {
    // 从 localStorage 读取数据，如果没有则使用初始数据
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('railwayPaymentRecords');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          return initialData;
        }
      }
    }
    return initialData;
  });
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<PaymentRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<PaymentRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [receivableErrorMessage, setReceivableErrorMessage] = useState<string>('');
  const [isReceivableDialogOpen, setIsReceivableDialogOpen] = useState(false);
  const [currentPaymentRecord, setCurrentPaymentRecord] = useState<PaymentRecord | null>(null);
  const [receivableFormData, setReceivableFormData] = useState<ReceivableFormData>({
    receivableNo: '',
    waybills: [{
      waybillNo: '',
      settlementQuantity: '',
      receivableAmountWithTax: '',
      receivableAmountWithoutTax: '',
      receivableTaxAmount: '',
      isManualEdit: false,
    }],
  });
  const [formData, setFormData] = useState<{
    paymentNo: string;
    details: Array<{
      invoiceType: InvoiceType;
      taxRate: number;
      payableAmountWithTax: string;
      payableAmountWithoutTax: string;
      payableTaxAmount: string;
      isManualEdit?: boolean; // 标记应付未税金额是否手工修改过
    }>;
  }>({
    paymentNo: '',
    details: [{ 
      invoiceType: '增值税普票', 
      taxRate: 0, 
      payableAmountWithTax: '', 
      payableAmountWithoutTax: '', 
      payableTaxAmount: '',
      isManualEdit: false 
    }],
  });

  // 监听数据变化，保存到 localStorage
  useEffect(() => {
    localStorage.setItem('railwayPaymentRecords', JSON.stringify(paymentRecords));
  }, [paymentRecords]);

  const toggleRow = (id: string) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(id)) {
      newExpandedRows.delete(id);
    } else {
      newExpandedRows.add(id);
    }
    setExpandedRows(newExpandedRows);
  };

  const formatAmount = (amount: number) => {
    return amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const calculateTotals = (details: PaymentDetail[]) => {
    return {
      totalAmountWithTax: details.reduce((sum, d) => sum + d.payableAmountWithTax, 0),
      totalAmountWithoutTax: details.reduce((sum, d) => sum + d.payableAmountWithoutTax, 0),
      totalTaxAmount: details.reduce((sum, d) => sum + d.payableTaxAmount, 0),
    };
  };

  // 校验应付单号唯一性
  const validatePaymentNo = (paymentNo: string, excludeId?: string): boolean => {
    if (!paymentNo) return true; // 空值不校验，会自动生成
    const exists = paymentRecords.some(
      record => record.paymentNo === paymentNo && record.id !== excludeId
    );
    return !exists;
  };

  const handleAddDetail = () => {
    setFormData({
      ...formData,
      details: [...formData.details, { 
        invoiceType: '增值税普票', 
        taxRate: 0, 
        payableAmountWithTax: '', 
        payableAmountWithoutTax: '', 
        payableTaxAmount: '',
        isManualEdit: false 
      }],
    });
  };

  const handleRemoveDetail = (index: number) => {
    if (formData.details.length > 1) {
      setFormData({
        ...formData,
        details: formData.details.filter((_, i) => i !== index),
      });
    }
  };

  const handleDetailChange = (index: number, field: string, value: string | number) => {
    const newDetails = [...formData.details];
    
    if (field === 'invoiceType') {
      newDetails[index] = {
        ...newDetails[index],
        invoiceType: value as InvoiceType,
        taxRate: value === '增值税专票' ? 9 : 0,
      };
      // 如果应付含税金额已填写且未手工修改过，重新计算
      const amountWithTax = parseFloat(newDetails[index].payableAmountWithTax) || 0;
      if (amountWithTax > 0 && !newDetails[index].isManualEdit) {
        const rate = value === '增值税专票' ? 9 : 0;
        const amountWithoutTax = rate > 0 
          ? Math.round((amountWithTax / (1 + rate / 100)) * 100) / 100 
          : amountWithTax;
        const taxAmount = Math.round((amountWithTax - amountWithoutTax) * 100) / 100;
        newDetails[index].payableAmountWithoutTax = amountWithoutTax.toFixed(2);
        newDetails[index].payableTaxAmount = taxAmount.toFixed(2);
      }
    } else if (field === 'taxRate') {
      newDetails[index].taxRate = Number(value);
      // 如果应付含税金额已填写且未手工修改过，重新计算
      const amountWithTax = parseFloat(newDetails[index].payableAmountWithTax) || 0;
      if (amountWithTax > 0 && !newDetails[index].isManualEdit) {
        const rate = Number(value);
        const amountWithoutTax = rate > 0 
          ? Math.round((amountWithTax / (1 + rate / 100)) * 100) / 100 
          : amountWithTax;
        const taxAmount = Math.round((amountWithTax - amountWithoutTax) * 100) / 100;
        newDetails[index].payableAmountWithoutTax = amountWithoutTax.toFixed(2);
        newDetails[index].payableTaxAmount = taxAmount.toFixed(2);
      }
    } else if (field === 'payableAmountWithTax') {
      newDetails[index].payableAmountWithTax = value as string;
      // 自动计算应付未税金额和应付税额（如果未手工修改过）
      const amountWithTax = parseFloat(value as string) || 0;
      if (amountWithTax > 0 && !newDetails[index].isManualEdit) {
        const rate = newDetails[index].taxRate;
        const amountWithoutTax = rate > 0 
          ? Math.round((amountWithTax / (1 + rate / 100)) * 100) / 100 
          : amountWithTax;
        const taxAmount = Math.round((amountWithTax - amountWithoutTax) * 100) / 100;
        newDetails[index].payableAmountWithoutTax = amountWithoutTax.toFixed(2);
        newDetails[index].payableTaxAmount = taxAmount.toFixed(2);
      } else if (amountWithTax === 0) {
        // 如果清空了应付含税金额，也清空其他字段
        newDetails[index].payableAmountWithoutTax = '';
        newDetails[index].payableTaxAmount = '';
      }
    } else if (field === 'payableAmountWithoutTax') {
      // 手工修改应付未税金额
      newDetails[index].payableAmountWithoutTax = value as string;
      newDetails[index].isManualEdit = true;
      // 根据手工修改的未税金额重新计算税额
      const amountWithTax = parseFloat(newDetails[index].payableAmountWithTax) || 0;
      const amountWithoutTax = parseFloat(value as string) || 0;
      const taxAmount = Math.round((amountWithTax - amountWithoutTax) * 100) / 100;
      newDetails[index].payableTaxAmount = taxAmount.toFixed(2);
    }
    
    setFormData({ ...formData, details: newDetails });
  };

  const handleAddSubmit = () => {
    // 校验应付单号唯一性
    const paymentNo = formData.paymentNo || `TYF002${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${String(Math.floor(Math.random() * 10000)).padStart(7, '0')}`;
    
    if (!validatePaymentNo(paymentNo)) {
      setErrorMessage('应付单号已存在，请修改');
      return;
    }

    const newDetails: PaymentDetail[] = formData.details.map((d, index) => {
      const amountWithTax = parseFloat(d.payableAmountWithTax) || 0;
      const amountWithoutTax = parseFloat(d.payableAmountWithoutTax) || 0;
      const taxAmount = parseFloat(d.payableTaxAmount) || 0;
      
      return {
        id: `${Date.now()}-${index}`,
        invoiceType: d.invoiceType,
        taxRate: d.taxRate,
        payableAmountWithTax: amountWithTax,
        payableAmountWithoutTax: amountWithoutTax,
        payableTaxAmount: taxAmount,
      };
    });

    const totals = calculateTotals(newDetails);
    const newRecord: PaymentRecord = {
      id: Date.now().toString(),
      paymentNo: paymentNo,
      details: newDetails,
      ...totals,
      createdAt: new Date().toLocaleString('zh-CN'),
      updatedAt: new Date().toLocaleString('zh-CN'),
    };

    setPaymentRecords([...paymentRecords, newRecord]);
    setIsAddDialogOpen(false);
    setErrorMessage('');
    setFormData({
      paymentNo: '',
      details: [{ 
        invoiceType: '增值税普票', 
        taxRate: 0, 
        payableAmountWithTax: '', 
        payableAmountWithoutTax: '', 
        payableTaxAmount: '',
        isManualEdit: false 
      }],
    });
  };

  const handleEditClick = (record: PaymentRecord) => {
    setEditingRecord(record);
    setFormData({
      paymentNo: record.paymentNo,
      details: record.details.map(d => ({
        invoiceType: d.invoiceType,
        taxRate: d.taxRate,
        payableAmountWithTax: d.payableAmountWithTax.toString(),
        payableAmountWithoutTax: d.payableAmountWithoutTax.toString(),
        payableTaxAmount: d.payableTaxAmount.toString(),
        isManualEdit: true, // 编辑时默认认为是手工修改过的，保持原有值
      })),
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit = () => {
    if (!editingRecord) return;

    // 校验应付单号唯一性（排除当前记录）
    if (!validatePaymentNo(formData.paymentNo, editingRecord.id)) {
      setErrorMessage('应付单号已存在，请修改');
      return;
    }

    const updatedDetails: PaymentDetail[] = formData.details.map((d, index) => {
      const amountWithTax = parseFloat(d.payableAmountWithTax) || 0;
      const amountWithoutTax = parseFloat(d.payableAmountWithoutTax) || 0;
      const taxAmount = parseFloat(d.payableTaxAmount) || 0;
      
      return {
        id: editingRecord.details[index]?.id || `${Date.now()}-${index}`,
        invoiceType: d.invoiceType,
        taxRate: d.taxRate,
        payableAmountWithTax: amountWithTax,
        payableAmountWithoutTax: amountWithoutTax,
        payableTaxAmount: taxAmount,
      };
    });

    const totals = calculateTotals(updatedDetails);
    const updatedRecord: PaymentRecord = {
      ...editingRecord,
      paymentNo: formData.paymentNo,
      details: updatedDetails,
      ...totals,
      updatedAt: new Date().toLocaleString('zh-CN'),
    };

    setPaymentRecords(paymentRecords.map(r => r.id === editingRecord.id ? updatedRecord : r));
    setIsEditDialogOpen(false);
    setEditingRecord(null);
    setErrorMessage('');
    setFormData({
      paymentNo: '',
      details: [{ 
        invoiceType: '增值税普票', 
        taxRate: 0, 
        payableAmountWithTax: '', 
        payableAmountWithoutTax: '', 
        payableTaxAmount: '',
        isManualEdit: false 
      }],
    });
  };

  const handleDeleteClick = (record: PaymentRecord) => {
    setDeletingRecord(record);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!deletingRecord) return;
    setPaymentRecords(paymentRecords.filter(r => r.id !== deletingRecord.id));
    setIsDeleteDialogOpen(false);
    setDeletingRecord(null);
  };

  // 应收计算相关函数
  const handleReceivableClick = (record: PaymentRecord) => {
    setCurrentPaymentRecord(record);
    if (record.receivableData) {
      // 如果已有应收数据，加载到表单
      setReceivableFormData({
        receivableNo: record.receivableData.receivableNo,
        waybills: record.receivableData.waybills.map(w => ({
          waybillNo: w.waybillNo,
          settlementQuantity: w.settlementQuantity.toString(),
          receivableAmountWithTax: w.receivableAmountWithTax.toString(),
          receivableAmountWithoutTax: w.receivableAmountWithoutTax.toString(),
          receivableTaxAmount: w.receivableTaxAmount.toString(),
          isManualEdit: true,
        })),
      });
    } else {
      // 清空表单
      setReceivableFormData({
        receivableNo: '',
        waybills: [{
          waybillNo: '',
          settlementQuantity: '',
          receivableAmountWithTax: '',
          receivableAmountWithoutTax: '',
          receivableTaxAmount: '',
          isManualEdit: false,
        }],
      });
    }
    setIsReceivableDialogOpen(true);
  };

  const handleAddWaybill = () => {
    setReceivableFormData({
      ...receivableFormData,
      waybills: [...receivableFormData.waybills, {
        waybillNo: '',
        settlementQuantity: '',
        receivableAmountWithTax: '',
        receivableAmountWithoutTax: '',
        receivableTaxAmount: '',
        isManualEdit: false,
      }],
    });
  };

  const handleRemoveWaybill = (index: number) => {
    if (receivableFormData.waybills.length > 1) {
      setReceivableFormData({
        ...receivableFormData,
        waybills: receivableFormData.waybills.filter((_, i) => i !== index),
      });
    }
  };

  const handleWaybillChange = (index: number, field: string, value: string) => {
    const newWaybills = [...receivableFormData.waybills];
    
    if (field === 'waybillNo') {
      newWaybills[index].waybillNo = value;
    } else if (field === 'settlementQuantity') {
      newWaybills[index].settlementQuantity = value;
    } else if (field === 'receivableAmountWithTax') {
      newWaybills[index].receivableAmountWithTax = value;
      // 自动计算应收未税金额和应收税额（如果未手工修改过）
      const amountWithTax = parseFloat(value) || 0;
      if (amountWithTax > 0 && !newWaybills[index].isManualEdit) {
        const amountWithoutTax = Math.round((amountWithTax / 1.09) * 100) / 100;
        const taxAmount = Math.round((amountWithTax - amountWithoutTax) * 100) / 100;
        newWaybills[index].receivableAmountWithoutTax = amountWithoutTax.toFixed(2);
        newWaybills[index].receivableTaxAmount = taxAmount.toFixed(2);
      } else if (amountWithTax === 0) {
        newWaybills[index].receivableAmountWithoutTax = '';
        newWaybills[index].receivableTaxAmount = '';
      }
    } else if (field === 'receivableAmountWithoutTax') {
      newWaybills[index].receivableAmountWithoutTax = value;
      newWaybills[index].isManualEdit = true;
      const amountWithTax = parseFloat(newWaybills[index].receivableAmountWithTax) || 0;
      const amountWithoutTax = parseFloat(value) || 0;
      const taxAmount = Math.round((amountWithTax - amountWithoutTax) * 100) / 100;
      newWaybills[index].receivableTaxAmount = taxAmount.toFixed(2);
    }
    
    setReceivableFormData({ ...receivableFormData, waybills: newWaybills });
  };

  const handleReceivableSubmit = () => {
    if (!currentPaymentRecord) return;

    // 校验应收单号
    if (!receivableFormData.receivableNo) {
      setReceivableErrorMessage('请输入应收单号');
      return;
    }

    // 校验应收单号唯一性（排除当前记录）
    const receivableNoExists = paymentRecords.some(
      r => r.receivableData?.receivableNo === receivableFormData.receivableNo && r.id !== currentPaymentRecord.id
    );
    if (receivableNoExists) {
      setReceivableErrorMessage('应收单号已存在，请修改');
      return;
    }

    // 校验运单号
    const hasEmptyWaybill = receivableFormData.waybills.some(w => !w.waybillNo);
    if (hasEmptyWaybill) {
      setReceivableErrorMessage('请填写所有运单号');
      return;
    }

    const waybills = receivableFormData.waybills.map((w, index) => ({
      id: `${Date.now()}-${index}`,
      waybillNo: w.waybillNo,
      settlementQuantity: parseFloat(w.settlementQuantity) || 0,
      receivableAmountWithTax: parseFloat(w.receivableAmountWithTax) || 0,
      receivableAmountWithoutTax: parseFloat(w.receivableAmountWithoutTax) || 0,
      receivableTaxAmount: parseFloat(w.receivableTaxAmount) || 0,
    }));

    const totals = {
      totalReceivableAmountWithTax: waybills.reduce((sum, w) => sum + w.receivableAmountWithTax, 0),
      totalReceivableAmountWithoutTax: waybills.reduce((sum, w) => sum + w.receivableAmountWithoutTax, 0),
      totalReceivableTaxAmount: waybills.reduce((sum, w) => sum + w.receivableTaxAmount, 0),
    };

    const receivableData = {
      receivableNo: receivableFormData.receivableNo,
      waybills,
      ...totals,
      createdAt: currentPaymentRecord.receivableData?.createdAt || new Date().toLocaleString('zh-CN'),
      updatedAt: new Date().toLocaleString('zh-CN'),
    };

    setPaymentRecords(paymentRecords.map(r => 
      r.id === currentPaymentRecord.id 
        ? { ...r, receivableData }
        : r
    ));

    setIsReceivableDialogOpen(false);
    setCurrentPaymentRecord(null);
    setReceivableErrorMessage('');
    setReceivableFormData({
      receivableNo: '',
      waybills: [{
        waybillNo: '',
        settlementQuantity: '',
        receivableAmountWithTax: '',
        receivableAmountWithoutTax: '',
        receivableTaxAmount: '',
        isManualEdit: false,
      }],
    });
  };


  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-gray-900">铁路应收计算工具</h1>
              <span className="text-sm text-gray-500">铁路应收数据管理</span>
            </div>
            <div className="flex items-center space-x-2">
              <User className="h-5 w-5 text-gray-400" />
              <span className="text-sm text-gray-700">纪小芹</span>
            </div>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow">
          {/* 页面标题 */}
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold text-gray-900">铁路应付单管理</h2>
              <Button onClick={() => setIsAddDialogOpen(true)} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                新增
              </Button>
            </div>
          </div>

          {/* 数据表格 */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="w-12"></TableHead>
                  <TableHead className="font-semibold">铁路应付单号</TableHead>
                  <TableHead className="font-semibold text-center">明细行数</TableHead>
                  <TableHead className="font-semibold text-right">应付含税金额合计</TableHead>
                  <TableHead className="font-semibold text-right">应付未税金额合计</TableHead>
                  <TableHead className="font-semibold text-right">应付税额合计</TableHead>
                  <TableHead className="font-semibold text-center">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paymentRecords.map((record) => (
                  <>
                    {/* 主数据行 */}
                    <TableRow 
                      key={record.id} 
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => toggleRow(record.id)}
                    >
                      <TableCell className="w-12">
                        <button className="p-1 hover:bg-gray-100 rounded">
                          {expandedRows.has(record.id) ? (
                            <ChevronUp className="h-4 w-4 text-gray-600" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-gray-600" />
                          )}
                        </button>
                      </TableCell>
                      <TableCell className="font-medium">{record.paymentNo}</TableCell>
                      <TableCell className="text-center">{record.details.length}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatAmount(record.totalAmountWithTax)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatAmount(record.totalAmountWithoutTax)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatAmount(record.totalTaxAmount)}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex justify-center space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReceivableClick(record);
                            }}
                            className="p-1 hover:bg-green-50 rounded text-green-600"
                            title="应收计算"
                          >
                            <Calculator className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditClick(record);
                            }}
                            className="p-1 hover:bg-blue-50 rounded text-blue-600"
                            title="编辑"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteClick(record);
                            }}
                            className="p-1 hover:bg-red-50 rounded text-red-600"
                            title="删除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* 展开的明细数据 */}
                    {expandedRows.has(record.id) && (
                      <TableRow key={`${record.id}-details`}>
                        <TableCell colSpan={7} className="p-0">
                          <div className="bg-gray-50 px-12 py-4">
                            {/* 应付明细 */}
                            <div className="mb-4">
                              <h4 className="text-sm font-semibold text-gray-700 mb-2">应付明细</h4>
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead className="font-medium">发票类型</TableHead>
                                    <TableHead className="font-medium text-center">税率</TableHead>
                                    <TableHead className="font-medium text-right">应付含税金额</TableHead>
                                    <TableHead className="font-medium text-right">应付未税金额</TableHead>
                                    <TableHead className="font-medium text-right">应付税额</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {record.details.map((detail) => (
                                    <TableRow key={detail.id} className="bg-white">
                                      <TableCell>{detail.invoiceType}</TableCell>
                                      <TableCell className="text-center">{detail.taxRate}%</TableCell>
                                      <TableCell className="text-right">
                                        {formatAmount(detail.payableAmountWithTax)}
                                      </TableCell>
                                      <TableCell className="text-right">
                                        {formatAmount(detail.payableAmountWithoutTax)}
                                      </TableCell>
                                      <TableCell className="text-right">
                                        {formatAmount(detail.payableTaxAmount)}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                            
                            {/* 应收数据 */}
                            {record.receivableData && (
                              <div className="mt-6">
                                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                                  应收数据 - 应收单号：{record.receivableData.receivableNo}
                                </h4>
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead className="font-medium">运单号</TableHead>
                                      <TableHead className="font-medium text-center">结算数量</TableHead>
                                      <TableHead className="font-medium text-right">应收含税金额</TableHead>
                                      <TableHead className="font-medium text-right">应收未税金额</TableHead>
                                      <TableHead className="font-medium text-right">应收税额</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {record.receivableData.waybills.map((waybill) => (
                                      <TableRow key={waybill.id} className="bg-white">
                                        <TableCell>{waybill.waybillNo}</TableCell>
                                        <TableCell className="text-center">{waybill.settlementQuantity}</TableCell>
                                        <TableCell className="text-right">
                                          {formatAmount(waybill.receivableAmountWithTax)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {formatAmount(waybill.receivableAmountWithoutTax)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {formatAmount(waybill.receivableTaxAmount)}
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                    {/* 合计行 */}
                                    <TableRow className="bg-gray-100 font-semibold">
                                      <TableCell>合计</TableCell>
                                      <TableCell></TableCell>
                                      <TableCell className="text-right">
                                        {formatAmount(record.receivableData.totalReceivableAmountWithTax)}
                                      </TableCell>
                                      <TableCell className="text-right">
                                        {formatAmount(record.receivableData.totalReceivableAmountWithoutTax)}
                                      </TableCell>
                                      <TableCell className="text-right">
                                        {formatAmount(record.receivableData.totalReceivableTaxAmount)}
                                      </TableCell>
                                    </TableRow>
                                  </TableBody>
                                </Table>
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </main>

      {/* 新增对话框 */}
      <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
        setIsAddDialogOpen(open);
        if (!open) setErrorMessage('');
      }}>
        <DialogContent className="w-auto min-w-[800px] max-w-[95vw] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>新增应付单</DialogTitle>
            <DialogDescription>填写应付单信息及明细数据</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">应付单号</Label>
                <Input
                  className="col-span-3"
                  value={formData.paymentNo}
                  onChange={(e) => {
                    setFormData({ ...formData, paymentNo: e.target.value });
                    setErrorMessage('');
                  }}
                  placeholder="留空自动生成"
                />
              </div>
              {errorMessage && (
                <div className="grid grid-cols-4 gap-4">
                  <div></div>
                  <div className="col-span-3">
                    <p className="text-sm text-red-600">{errorMessage}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-4">
                <Label className="text-base font-semibold">明细数据</Label>
                <Button size="sm" variant="outline" onClick={handleAddDetail}>
                  <Plus className="h-3 w-3 mr-1" /> 添加明细
                </Button>
              </div>
              <div className="space-y-3">
                {formData.details.map((detail, index) => (
                  <div key={index} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex gap-3 items-end">
                      <div className="flex-1 min-w-[150px]">
                        <Label className="text-xs text-gray-500">发票类型</Label>
                        <Select
                          value={detail.invoiceType}
                          onValueChange={(value) => handleDetailChange(index, 'invoiceType', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {invoiceTypes.map(type => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-24">
                        <Label className="text-xs text-gray-500">税率</Label>
                        <Select
                          value={detail.taxRate.toString()}
                          onValueChange={(value) => handleDetailChange(index, 'taxRate', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {taxRates.map(rate => (
                              <SelectItem key={rate} value={rate.toString()}>{rate}%</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex-1 min-w-[140px]">
                        <Label className="text-xs text-gray-500">应付含税金额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={detail.payableAmountWithTax}
                          onChange={(e) => handleDetailChange(index, 'payableAmountWithTax', e.target.value)}
                          placeholder="输入金额"
                        />
                      </div>
                      <div className="flex-1 min-w-[140px]">
                        <Label className="text-xs text-gray-500">应付未税金额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={detail.payableAmountWithoutTax}
                          onChange={(e) => handleDetailChange(index, 'payableAmountWithoutTax', e.target.value)}
                          placeholder="自动计算/可修改"
                          className="bg-white"
                        />
                      </div>
                      <div className="w-28 flex-shrink-0">
                        <Label className="text-xs text-gray-500">应付税额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={detail.payableTaxAmount}
                          readOnly
                          className="bg-gray-100"
                          placeholder="自动计算"
                        />
                      </div>
                      {formData.details.length > 1 && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => handleRemoveDetail(index)}
                          className="text-red-600 hover:bg-red-50 self-end flex-shrink-0"
                        >
                          删除
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>取消</Button>
            <Button onClick={handleAddSubmit} className="bg-blue-600 hover:bg-blue-700">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑对话框 */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) setErrorMessage('');
      }}>
        <DialogContent className="w-auto min-w-[800px] max-w-[95vw] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>编辑应付单</DialogTitle>
            <DialogDescription>修改应付单信息及明细数据</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">应付单号</Label>
                <Input
                  className="col-span-3"
                  value={formData.paymentNo}
                  onChange={(e) => {
                    setFormData({ ...formData, paymentNo: e.target.value });
                    setErrorMessage('');
                  }}
                />
              </div>
              {errorMessage && (
                <div className="grid grid-cols-4 gap-4">
                  <div></div>
                  <div className="col-span-3">
                    <p className="text-sm text-red-600">{errorMessage}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-4">
                <Label className="text-base font-semibold">明细数据</Label>
                <Button size="sm" variant="outline" onClick={handleAddDetail}>
                  <Plus className="h-3 w-3 mr-1" /> 添加明细
                </Button>
              </div>
              <div className="space-y-3">
                {formData.details.map((detail, index) => (
                  <div key={index} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex gap-3 items-end">
                      <div className="flex-1 min-w-[150px]">
                        <Label className="text-xs text-gray-500">发票类型</Label>
                        <Select
                          value={detail.invoiceType}
                          onValueChange={(value) => handleDetailChange(index, 'invoiceType', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {invoiceTypes.map(type => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-24">
                        <Label className="text-xs text-gray-500">税率</Label>
                        <Select
                          value={detail.taxRate.toString()}
                          onValueChange={(value) => handleDetailChange(index, 'taxRate', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {taxRates.map(rate => (
                              <SelectItem key={rate} value={rate.toString()}>{rate}%</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex-1 min-w-[140px]">
                        <Label className="text-xs text-gray-500">应付含税金额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={detail.payableAmountWithTax}
                          onChange={(e) => handleDetailChange(index, 'payableAmountWithTax', e.target.value)}
                          placeholder="输入金额"
                        />
                      </div>
                      <div className="flex-1 min-w-[140px]">
                        <Label className="text-xs text-gray-500">应付未税金额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={detail.payableAmountWithoutTax}
                          onChange={(e) => handleDetailChange(index, 'payableAmountWithoutTax', e.target.value)}
                          placeholder="自动计算/可修改"
                          className="bg-white"
                        />
                      </div>
                      <div className="w-28 flex-shrink-0">
                        <Label className="text-xs text-gray-500">应付税额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={detail.payableTaxAmount}
                          readOnly
                          className="bg-gray-100"
                          placeholder="自动计算"
                        />
                      </div>
                      {formData.details.length > 1 && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => handleRemoveDetail(index)}
                          className="text-red-600 hover:bg-red-50 self-end flex-shrink-0"
                        >
                          删除
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>取消</Button>
            <Button onClick={handleEditSubmit} className="bg-blue-600 hover:bg-blue-700">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              确定要删除应付单 {deletingRecord?.paymentNo} 吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>取消</Button>
            <Button onClick={handleDeleteConfirm} className="bg-red-600 hover:bg-red-700">删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 应收计算对话框 */}
      <Dialog open={isReceivableDialogOpen} onOpenChange={(open) => {
        setIsReceivableDialogOpen(open);
        if (!open) setReceivableErrorMessage('');
      }}>
        <DialogContent className="w-auto min-w-[800px] max-w-[95vw] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>应收计算</DialogTitle>
            <DialogDescription>
              应付单号：{currentPaymentRecord?.paymentNo}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">铁路应收单号</Label>
                <Input
                  className="col-span-3"
                  value={receivableFormData.receivableNo}
                  onChange={(e) => {
                    setReceivableFormData({ ...receivableFormData, receivableNo: e.target.value });
                    setReceivableErrorMessage('');
                  }}
                  placeholder="输入应收单号"
                />
              </div>
              {receivableErrorMessage && (
                <div className="grid grid-cols-4 gap-4">
                  <div></div>
                  <div className="col-span-3">
                    <p className="text-sm text-red-600">{receivableErrorMessage}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-4">
                <Label className="text-base font-semibold">运单明细</Label>
                <Button size="sm" variant="outline" onClick={handleAddWaybill}>
                  <Plus className="h-3 w-3 mr-1" /> 添加运单
                </Button>
              </div>
              <div className="space-y-3">
                {receivableFormData.waybills.map((waybill, index) => (
                  <div key={index} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex gap-3 items-end">
                      <div className="flex-1 min-w-[150px]">
                        <Label className="text-xs text-gray-500">运单号</Label>
                        <Input
                          value={waybill.waybillNo}
                          onChange={(e) => handleWaybillChange(index, 'waybillNo', e.target.value)}
                          placeholder="输入运单号"
                        />
                      </div>
                      <div className="w-28">
                        <Label className="text-xs text-gray-500">结算数量</Label>
                        <Input
                          type="number"
                          step="1"
                          value={waybill.settlementQuantity}
                          onChange={(e) => handleWaybillChange(index, 'settlementQuantity', e.target.value)}
                          placeholder="数量"
                        />
                      </div>
                      <div className="flex-1 min-w-[140px]">
                        <Label className="text-xs text-gray-500">应收含税金额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={waybill.receivableAmountWithTax}
                          onChange={(e) => handleWaybillChange(index, 'receivableAmountWithTax', e.target.value)}
                          placeholder="输入金额"
                        />
                      </div>
                      <div className="flex-1 min-w-[140px]">
                        <Label className="text-xs text-gray-500">应收未税金额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={waybill.receivableAmountWithoutTax}
                          onChange={(e) => handleWaybillChange(index, 'receivableAmountWithoutTax', e.target.value)}
                          placeholder="自动计算/可修改"
                          className="bg-white"
                        />
                      </div>
                      <div className="w-28 flex-shrink-0">
                        <Label className="text-xs text-gray-500">应收税额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={waybill.receivableTaxAmount}
                          readOnly
                          className="bg-gray-100"
                          placeholder="自动计算"
                        />
                      </div>
                      {receivableFormData.waybills.length > 1 && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => handleRemoveWaybill(index)}
                          className="text-red-600 hover:bg-red-50 self-end flex-shrink-0"
                        >
                          删除
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReceivableDialogOpen(false)}>取消</Button>
            <Button onClick={handleReceivableSubmit} className="bg-green-600 hover:bg-green-700">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
