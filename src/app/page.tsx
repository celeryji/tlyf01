'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronUp, ChevronDown, Edit2, Trash2, Plus, User, Calculator, Upload, Loader2, Eye, X, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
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
  const [isInitialized, setIsInitialized] = useState(false);
  const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>(initialData);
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
    receivables: [{
      receivableNo: '',
      waybills: [{
        waybillNo: '',
        settlementQuantity: '',
        receivableAmountWithTax: '',
        receivableAmountWithoutTax: '',
        receivableTaxAmount: '',
        serviceFeeAmountWithTax: '',
        serviceFeeAmountWithoutTax: '',
        serviceFeeTaxAmount: '',
        isManualEdit: false,
      }],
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
    attachments: Array<{
      id: string;
      name: string;
      data: string; // base64数据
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
    attachments: [],
  });
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // PDF转图片（在浏览器端处理）
  const pdfToImages = async (pdfBase64: string): Promise<string[]> => {
    // 动态加载pdf.js
    const pdfjsLib = await import('pdfjs-dist');
    
    // 设置worker路径
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.mjs';
    
    const images: string[] = [];
    
    try {
      const pdfBuffer = Uint8Array.from(atob(pdfBase64.split(',')[1]), c => c.charCodeAt(0));
      
      const pdfDoc = await pdfjsLib.getDocument({
        data: pdfBuffer,
      }).promise;
      
      const numPages = pdfDoc.numPages;
      
      for (let i = 1; i <= numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const scale = 2; // 放大倍数，提高清晰度
        const viewport = page.getViewport({ scale });
        
        // 创建canvas
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        
        // 设置背景为白色
        if (context) {
          context.fillStyle = 'white';
          context.fillRect(0, 0, viewport.width, viewport.height);
        }
        
        // 渲染PDF页面
        await page.render({
          canvasContext: context!,
          viewport: viewport,
          canvas: canvas,
        } as Parameters<typeof page.render>[0]).promise;
        
        // 转换为base64图片
        const imageData = canvas.toDataURL('image/png');
        images.push(imageData);
      }
    } catch (error) {
      console.error('PDF转换错误:', error);
      throw error;
    }
    
    return images;
  };

  // 处理发票上传识别（支持多文件，并行处理）
  const handleInvoiceUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    // 验证文件类型（支持图片和PDF）
    const validFiles = Array.from(files).filter(file => 
      file.type.startsWith('image/') || file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    );
    if (validFiles.length === 0) {
      setUploadError('请上传图片或PDF文件');
      return;
    }

    if (validFiles.length < files.length) {
      setUploadError('部分非图片/PDF文件已跳过');
    }

    setIsUploading(true);
    setUploadError('');

    try {
      // 第一步：并行读取所有文件
      const fileReadPromises = validFiles.map(file => 
        new Promise<{ file: File; base64Data: string }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve({ file, base64Data: e.target?.result as string });
          reader.onerror = () => reject(new Error(`文件 ${file.name} 读取失败`));
          reader.readAsDataURL(file);
        })
      );

      const fileResults = await Promise.allSettled(fileReadPromises);
      
      // 收集成功读取的文件
      const successfulFileResults = fileResults
        .filter((r): r is PromiseFulfilledResult<{ file: File; base64Data: string }> => r.status === 'fulfilled')
        .map(r => r.value);

      // 添加所有附件到列表
      successfulFileResults.forEach(({ file, base64Data }) => {
        const attachmentId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        setFormData(prev => ({
          ...prev,
          attachments: [...prev.attachments, {
            id: attachmentId,
            name: file.name,
            data: base64Data,
          }],
        }));
      });

      // 第二步：并行处理PDF转换和收集所有待识别图片
      const imageCollectionPromises = successfulFileResults.map(async ({ file, base64Data }) => {
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        
        if (isPdf) {
          try {
            const result = await pdfToImages(base64Data);
            return result.images;
          } catch (pdfError) {
            console.error('PDF转换失败:', file.name, pdfError);
            return [];
          }
        } else {
          return [base64Data];
        }
      });

      const imageArrays = await Promise.all(imageCollectionPromises);
      const allImages = imageArrays.flat();

      if (allImages.length === 0) {
        setUploadError('所有文件处理失败，无法识别');
        return;
      }

      // 第三步：批量调用识别API（支持并行处理）
      const response = await fetch('/api/recognize-invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fileData: allImages }),
      });

      const result = await response.json();
      console.log('识别API响应:', result);

      if (result.recognitionSuccess && result.invoices && result.invoices.length > 0) {
        // 添加所有识别到的发票明细行，以及印花税明细行
        const newDetails: Array<{
          invoiceType: InvoiceType;
          taxRate: number;
          payableAmountWithTax: string;
          payableAmountWithoutTax: string;
          payableTaxAmount: string;
          isManualEdit: boolean;
        }> = [];
        
        result.invoices.forEach((invoice: {
          invoiceType: string;
          taxRate: number;
          amountWithTax: number;
          amountWithoutTax: number;
          taxAmount: number;
          hasStampDuty?: boolean;
          stampDutyAmount?: number;
        }) => {
          // 添加发票明细行
          newDetails.push({
            invoiceType: invoice.invoiceType as InvoiceType,
            taxRate: invoice.taxRate,
            payableAmountWithTax: invoice.amountWithTax.toString(),
            payableAmountWithoutTax: invoice.amountWithoutTax.toString(),
            payableTaxAmount: invoice.taxAmount.toString(),
            isManualEdit: false,
          });
          
          // 如果有印花税，额外添加印花税明细行
          if (invoice.hasStampDuty && invoice.stampDutyAmount && invoice.stampDutyAmount > 0) {
            newDetails.push({
              invoiceType: '印花税' as InvoiceType,
              taxRate: 0,
              payableAmountWithTax: invoice.stampDutyAmount.toString(),
              payableAmountWithoutTax: invoice.stampDutyAmount.toString(),
              payableTaxAmount: '0',
              isManualEdit: false,
            });
          }
        });
        
        setFormData(prev => ({
          ...prev,
          details: [...prev.details, ...newDetails],
        }));
      } else {
        // 识别失败但不影响附件保存
        console.warn('发票识别失败:', result.errorMessage);
        if (result.errorMessage) {
          setUploadError(result.errorMessage);
        }
      }
    } catch (error) {
      console.error('文件处理失败:', error);
      setUploadError('文件处理失败，请重试');
    } finally {
      setIsUploading(false);
    }

    // 清空文件输入
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 删除附件
  const handleDeleteAttachment = (attachmentId: string) => {
    setFormData(prev => ({
      ...prev,
      attachments: prev.attachments.filter(a => a.id !== attachmentId),
    }));
  };

  // 查看附件
  const handleViewAttachment = (attachmentData: string) => {
    setPreviewImage(attachmentData);
  };

  // 初始化：从 localStorage 读取数据
  useEffect(() => {
    const saved = localStorage.getItem('railwayPaymentRecords');
    if (saved !== null) {
      // localStorage中有数据（包括空数组），使用它
      try {
        const parsed = JSON.parse(saved);
        // 无论是否为空数组，都使用localStorage的数据
        if (Array.isArray(parsed)) {
          setPaymentRecords(parsed);
        }
      } catch {
        // 解析失败，使用初始数据
      }
    }
    // 如果localStorage中没有数据，保持initialData
    setIsInitialized(true);
  }, []);

  // 监听数据变化，保存到 localStorage
  useEffect(() => {
    // 只有初始化完成后才保存，避免初始数据覆盖localStorage
    if (isInitialized) {
      localStorage.setItem('railwayPaymentRecords', JSON.stringify(paymentRecords));
    }
  }, [paymentRecords, isInitialized]);

  const toggleRow = (id: string) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(id)) {
      newExpandedRows.delete(id);
    } else {
      newExpandedRows.add(id);
    }
    setExpandedRows(newExpandedRows);
  };

  const formatAmount = (amount: number | undefined) => {
    if (amount === undefined || amount === null) return '-';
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

    // 过滤掉应付含税金额为0或空的明细行
    const filteredDetails = formData.details.filter((d) => {
      const amountWithTax = parseFloat(d.payableAmountWithTax) || 0;
      return amountWithTax !== 0;
    });

    // 如果过滤后没有明细行，保留一行空明细
    const detailsToProcess = filteredDetails.length > 0 ? filteredDetails : [{
      invoiceType: '增值税普票' as const,
      taxRate: 0,
      payableAmountWithTax: '',
      payableAmountWithoutTax: '',
      payableTaxAmount: '',
      isManualEdit: false
    }];

    const newDetails: PaymentDetail[] = detailsToProcess.map((d, index) => {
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
      attachments: formData.attachments,
      ...totals,
      createdAt: new Date().toLocaleString('zh-CN'),
      updatedAt: new Date().toLocaleString('zh-CN'),
    };

    setPaymentRecords([...paymentRecords, newRecord]);
    setIsAddDialogOpen(false);
    setErrorMessage('');
    setUploadError('');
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
      attachments: [],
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
      attachments: record.attachments || [],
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

    // 过滤掉应付含税金额为0或空的明细行
    const filteredDetails = formData.details.filter((d) => {
      const amountWithTax = parseFloat(d.payableAmountWithTax) || 0;
      return amountWithTax !== 0;
    });

    // 如果过滤后没有明细行，保留一行空明细
    const detailsToProcess = filteredDetails.length > 0 ? filteredDetails : [{
      invoiceType: '增值税普票' as const,
      taxRate: 0,
      payableAmountWithTax: '',
      payableAmountWithoutTax: '',
      payableTaxAmount: '',
      isManualEdit: false
    }];

    const updatedDetails: PaymentDetail[] = detailsToProcess.map((d, index) => {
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
      attachments: formData.attachments,
      ...totals,
      updatedAt: new Date().toLocaleString('zh-CN'),
    };

    setPaymentRecords(paymentRecords.map(r => r.id === editingRecord.id ? updatedRecord : r));
    setIsEditDialogOpen(false);
    setEditingRecord(null);
    setErrorMessage('');
    setUploadError('');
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
      attachments: [],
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

  // 导出Excel
  const handleExportToExcel = (record: PaymentRecord) => {
    const workbook = XLSX.utils.book_new();

    // 应付明细Sheet
    const paymentData = [
      ['应付单号', record.paymentNo],
      ['创建时间', record.createdAt],
      ['更新时间', record.updatedAt],
      [],
      ['发票类型', '税率', '应付含税金额', '应付未税金额', '应付税额'],
      ...record.details.map(detail => [
        detail.invoiceType,
        `${detail.taxRate}%`,
        detail.payableAmountWithTax,
        detail.payableAmountWithoutTax,
        detail.payableTaxAmount,
      ]),
      [],
      ['合计', '', record.totalAmountWithTax, record.totalAmountWithoutTax, record.totalTaxAmount],
    ];
    const paymentSheet = XLSX.utils.aoa_to_sheet(paymentData);
    
    // 设置列宽
    paymentSheet['!cols'] = [
      { wch: 15 },
      { wch: 10 },
      { wch: 18 },
      { wch: 18 },
      { wch: 15 },
    ];
    
    XLSX.utils.book_append_sheet(workbook, paymentSheet, '应付明细');

    // 应收明细Sheet（如果有）
    if (record.receivableRecords && record.receivableRecords.length > 0) {
      const receivableData: (string | number)[][] = [
        ['应收明细'],
        [],
      ];

      record.receivableRecords.forEach((receivable, index) => {
        // 应收单标题
        receivableData.push([`应收单号：${receivable.receivableNo}`]);
        receivableData.push([]);
        
        // 表头
        receivableData.push([
          '运单号', '结算数量',
          '铁路运费-应收含税金额', '铁路运费-应收未税金额', '铁路运费-应收税额',
          '服务费-应收含税金额', '服务费-应收未税金额', '服务费-应收税额',
        ]);
        
        // 数据行
        receivable.waybills.forEach(waybill => {
          receivableData.push([
            waybill.waybillNo,
            waybill.settlementQuantity,
            waybill.receivableAmountWithTax,
            waybill.receivableAmountWithoutTax,
            waybill.receivableTaxAmount,
            waybill.serviceFeeAmountWithTax || 0,
            waybill.serviceFeeAmountWithoutTax || 0,
            waybill.serviceFeeTaxAmount || 0,
          ]);
        });
        
        // 合计行
        receivableData.push([
          '合计',
          receivable.waybills.reduce((sum, w) => sum + w.settlementQuantity, 0),
          receivable.totalReceivableAmountWithTax,
          receivable.totalReceivableAmountWithoutTax,
          receivable.totalReceivableTaxAmount,
          receivable.totalServiceFeeAmountWithTax || 0,
          receivable.totalServiceFeeAmountWithoutTax || 0,
          receivable.totalServiceFeeTaxAmount || 0,
        ]);
        
        receivableData.push([]);
      });

      const receivableSheet = XLSX.utils.aoa_to_sheet(receivableData);
      
      // 设置列宽
      receivableSheet['!cols'] = [
        { wch: 20 },
        { wch: 12 },
        { wch: 22 },
        { wch: 22 },
        { wch: 18 },
        { wch: 20 },
        { wch: 20 },
        { wch: 16 },
      ];
      
      XLSX.utils.book_append_sheet(workbook, receivableSheet, '应收明细');
    }

    // 下载文件
    const fileName = `${record.paymentNo}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  // 应收计算相关函数
  const handleReceivableClick = (record: PaymentRecord) => {
    setCurrentPaymentRecord(record);
    if (record.receivableRecords && record.receivableRecords.length > 0) {
      // 如果已有应收数据，加载到表单
      setReceivableFormData({
        receivables: record.receivableRecords.map(r => ({
          receivableNo: r.receivableNo,
          waybills: r.waybills.map(w => ({
            waybillNo: w.waybillNo,
            settlementQuantity: w.settlementQuantity.toString(),
            receivableAmountWithTax: w.receivableAmountWithTax.toString(),
            receivableAmountWithoutTax: w.receivableAmountWithoutTax.toString(),
            receivableTaxAmount: w.receivableTaxAmount.toString(),
            serviceFeeAmountWithTax: w.serviceFeeAmountWithTax?.toString() || '',
            serviceFeeAmountWithoutTax: w.serviceFeeAmountWithoutTax?.toString() || '',
            serviceFeeTaxAmount: w.serviceFeeTaxAmount?.toString() || '',
            isManualEdit: true,
          })),
        })),
      });
    } else {
      // 清空表单
      setReceivableFormData({
        receivables: [{
          receivableNo: '',
          waybills: [{
            waybillNo: '',
            settlementQuantity: '',
            receivableAmountWithTax: '',
            receivableAmountWithoutTax: '',
            receivableTaxAmount: '',
            serviceFeeAmountWithTax: '',
            serviceFeeAmountWithoutTax: '',
            serviceFeeTaxAmount: '',
            isManualEdit: false,
          }],
        }],
      });
    }
    setIsReceivableDialogOpen(true);
  };

  // 添加应收单
  const handleAddReceivable = () => {
    setReceivableFormData({
      ...receivableFormData,
      receivables: [...receivableFormData.receivables, {
        receivableNo: '',
        waybills: [{
          waybillNo: '',
          settlementQuantity: '',
          receivableAmountWithTax: '',
          receivableAmountWithoutTax: '',
          receivableTaxAmount: '',
          serviceFeeAmountWithTax: '',
          serviceFeeAmountWithoutTax: '',
          serviceFeeTaxAmount: '',
          isManualEdit: false,
        }],
      }],
    });
  };

  // 删除应收单
  const handleRemoveReceivable = (receivableIndex: number) => {
    if (receivableFormData.receivables.length > 1) {
      setReceivableFormData({
        ...receivableFormData,
        receivables: receivableFormData.receivables.filter((_, i) => i !== receivableIndex),
      });
    }
  };

  // 计算应收含税金额总计
  const calculateTotalReceivableAmountWithTax = useCallback(() => {
    if (!currentPaymentRecord) return 0;
    
    let normalInvoiceSum = 0;
    let specialInvoiceSum = 0;
    
    currentPaymentRecord.details.forEach(detail => {
      if (detail.invoiceType === '增值税普票' && detail.taxRate === 0) {
        normalInvoiceSum += detail.payableAmountWithTax;
      } else if (detail.invoiceType === '增值税专票' && detail.taxRate === 9) {
        specialInvoiceSum += detail.payableAmountWithTax;
      }
    });
    
    return Math.round(normalInvoiceSum * 1.09 * 100) / 100 + specialInvoiceSum;
  }, [currentPaymentRecord]);

  // 计算服务费应收含税金额总计
  const calculateServiceFeeTotal = useCallback(() => {
    if (!currentPaymentRecord) return 0;
    
    let total = 0;
    currentPaymentRecord.details.forEach(detail => {
      // 增值税普票且税率为6% 或 增值税专票且税率为6%
      if ((detail.invoiceType === '增值税普票' || detail.invoiceType === '增值税专票') && detail.taxRate === 6) {
        total += detail.payableAmountWithTax;
      }
    });
    
    return total;
  }, [currentPaymentRecord]);

  // 自动计算并分配应收含税金额
  const autoCalculateReceivableAmounts = useCallback((receivables: typeof receivableFormData.receivables) => {
    const totalRailwayAmount = calculateTotalReceivableAmountWithTax();
    const totalServiceFeeAmount = calculateServiceFeeTotal();
    
    // 计算所有应收单的结算数量合计
    const allSettlementQuantities = receivables.map(r => 
      r.waybills.reduce((sum, w) => sum + (parseFloat(w.settlementQuantity) || 0), 0)
    );
    const totalSettlementQuantity = allSettlementQuantities.reduce((sum, q) => sum + q, 0);
    
    if (totalSettlementQuantity === 0) return receivables;
    
    // 计算每个应收单的铁路运费应收含税金额合计（最后一个倒减）
    const railwayAmounts: number[] = [];
    let allocatedRailwayAmount = 0;
    
    receivables.forEach((receivable, index) => {
      const receivableSettlementQty = allSettlementQuantities[index];
      
      if (index === receivables.length - 1) {
        // 最后一个应收单：倒减
        railwayAmounts.push(Math.round((totalRailwayAmount - allocatedRailwayAmount) * 100) / 100);
      } else {
        // 按比例分配
        const amount = Math.round((receivableSettlementQty / totalSettlementQuantity) * totalRailwayAmount * 100) / 100;
        railwayAmounts.push(amount);
        allocatedRailwayAmount += amount;
      }
    });
    
    // 计算每个应收单的服务费应收含税金额合计（最后一个倒减）
    const serviceFeeAmounts: number[] = [];
    let allocatedServiceFeeAmount = 0;
    
    receivables.forEach((receivable, index) => {
      const receivableSettlementQty = allSettlementQuantities[index];
      
      if (index === receivables.length - 1) {
        // 最后一个应收单：倒减
        serviceFeeAmounts.push(Math.round((totalServiceFeeAmount - allocatedServiceFeeAmount) * 100) / 100);
      } else {
        // 按比例分配
        const amount = Math.round((receivableSettlementQty / totalSettlementQuantity) * totalServiceFeeAmount * 100) / 100;
        serviceFeeAmounts.push(amount);
        allocatedServiceFeeAmount += amount;
      }
    });
    
    // 计算每个运单的应收含税金额和应收未税金额（最后一个倒减）
    return receivables.map((receivable, receivableIndex) => {
      const railwayAmountWithTax = railwayAmounts[receivableIndex];
      // 铁路运费应收单的应收未税金额合计 = 应收含税金额合计 / 1.09
      const railwayAmountWithoutTax = Math.round((railwayAmountWithTax / 1.09) * 100) / 100;
      
      const serviceFeeAmountWithTax = serviceFeeAmounts[receivableIndex];
      // 服务费应收单的应收未税金额合计 = 应收含税金额合计 / 1.06
      const serviceFeeAmountWithoutTax = Math.round((serviceFeeAmountWithTax / 1.06) * 100) / 100;
      
      const waybillSettlementQtySum = allSettlementQuantities[receivableIndex];
      
      if (waybillSettlementQtySum === 0) return receivable;
      
      let waybillAllocatedRailwayWithTax = 0;
      let waybillAllocatedRailwayWithoutTax = 0;
      let waybillAllocatedServiceFeeWithTax = 0;
      let waybillAllocatedServiceFeeWithoutTax = 0;
      
      const updatedWaybills = receivable.waybills.map((waybill, waybillIndex) => {
        const settlementQty = parseFloat(waybill.settlementQuantity) || 0;
        
        let railwayWithTax: number;
        let railwayWithoutTax: number;
        let serviceFeeWithTax: number;
        let serviceFeeWithoutTax: number;
        
        if (waybillIndex === receivable.waybills.length - 1) {
          // 最后一个运单：倒减
          railwayWithTax = Math.round((railwayAmountWithTax - waybillAllocatedRailwayWithTax) * 100) / 100;
          railwayWithoutTax = Math.round((railwayAmountWithoutTax - waybillAllocatedRailwayWithoutTax) * 100) / 100;
          serviceFeeWithTax = Math.round((serviceFeeAmountWithTax - waybillAllocatedServiceFeeWithTax) * 100) / 100;
          serviceFeeWithoutTax = Math.round((serviceFeeAmountWithoutTax - waybillAllocatedServiceFeeWithoutTax) * 100) / 100;
        } else {
          // 按比例分配铁路运费应收含税金额
          railwayWithTax = Math.round((settlementQty / waybillSettlementQtySum) * railwayAmountWithTax * 100) / 100;
          waybillAllocatedRailwayWithTax += railwayWithTax;
          // 铁路运费应收未税金额 = 应收含税金额 / 1.09
          railwayWithoutTax = Math.round((railwayWithTax / 1.09) * 100) / 100;
          waybillAllocatedRailwayWithoutTax += railwayWithoutTax;
          
          // 按比例分配服务费应收含税金额
          serviceFeeWithTax = Math.round((settlementQty / waybillSettlementQtySum) * serviceFeeAmountWithTax * 100) / 100;
          waybillAllocatedServiceFeeWithTax += serviceFeeWithTax;
          // 服务费应收未税金额 = 应收含税金额 / 1.06
          serviceFeeWithoutTax = Math.round((serviceFeeWithTax / 1.06) * 100) / 100;
          waybillAllocatedServiceFeeWithoutTax += serviceFeeWithoutTax;
        }
        
        // 铁路运费应收税额 = 应收含税金额 - 应收未税金额
        const railwayTaxAmount = Math.round((railwayWithTax - railwayWithoutTax) * 100) / 100;
        // 服务费应收税额 = 应收含税金额 - 应收未税金额
        const serviceFeeTaxAmount = Math.round((serviceFeeWithTax - serviceFeeWithoutTax) * 100) / 100;
        
        return {
          ...waybill,
          receivableAmountWithTax: railwayWithTax.toFixed(2),
          receivableAmountWithoutTax: railwayWithoutTax.toFixed(2),
          receivableTaxAmount: railwayTaxAmount.toFixed(2),
          serviceFeeAmountWithTax: serviceFeeWithTax.toFixed(2),
          serviceFeeAmountWithoutTax: serviceFeeWithoutTax.toFixed(2),
          serviceFeeTaxAmount: serviceFeeTaxAmount.toFixed(2),
          isManualEdit: false,
        };
      });
      
      return {
        ...receivable,
        waybills: updatedWaybills,
      };
    });
  }, [calculateTotalReceivableAmountWithTax, calculateServiceFeeTotal]);

  // 添加运单
  const handleAddWaybill = (receivableIndex: number) => {
    const newReceivables = [...receivableFormData.receivables];
    newReceivables[receivableIndex].waybills.push({
      waybillNo: '',
      settlementQuantity: '',
      receivableAmountWithTax: '',
      receivableAmountWithoutTax: '',
      receivableTaxAmount: '',
      serviceFeeAmountWithTax: '',
      serviceFeeAmountWithoutTax: '',
      serviceFeeTaxAmount: '',
      isManualEdit: false,
    });
    setReceivableFormData({ ...receivableFormData, receivables: newReceivables });
  };

  // 删除运单
  const handleRemoveWaybill = (receivableIndex: number, waybillIndex: number) => {
    const newReceivables = [...receivableFormData.receivables];
    if (newReceivables[receivableIndex].waybills.length > 1) {
      newReceivables[receivableIndex].waybills = newReceivables[receivableIndex].waybills.filter(
        (_, i) => i !== waybillIndex
      );
      setReceivableFormData({ ...receivableFormData, receivables: newReceivables });
    }
  };

  // 应收单号变化
  const handleReceivableNoChange = (receivableIndex: number, value: string) => {
    const newReceivables = [...receivableFormData.receivables];
    newReceivables[receivableIndex].receivableNo = value;
    setReceivableFormData({ ...receivableFormData, receivables: newReceivables });
    setReceivableErrorMessage('');
  };

  // 运单字段变化
  const handleWaybillChange = (receivableIndex: number, waybillIndex: number, field: string, value: string) => {
    const newReceivables = [...receivableFormData.receivables];
    const waybill = newReceivables[receivableIndex].waybills[waybillIndex];
    
    if (field === 'waybillNo') {
      waybill.waybillNo = value;
    } else if (field === 'settlementQuantity') {
      waybill.settlementQuantity = value;
    } else if (field === 'receivableAmountWithTax') {
      waybill.receivableAmountWithTax = value;
      const amountWithTax = parseFloat(value) || 0;
      if (amountWithTax > 0 && !waybill.isManualEdit) {
        const amountWithoutTax = Math.round((amountWithTax / 1.09) * 100) / 100;
        const taxAmount = Math.round((amountWithTax - amountWithoutTax) * 100) / 100;
        waybill.receivableAmountWithoutTax = amountWithoutTax.toFixed(2);
        waybill.receivableTaxAmount = taxAmount.toFixed(2);
      } else if (amountWithTax === 0) {
        waybill.receivableAmountWithoutTax = '';
        waybill.receivableTaxAmount = '';
      }
    } else if (field === 'receivableAmountWithoutTax') {
      waybill.receivableAmountWithoutTax = value;
      waybill.isManualEdit = true;
      const amountWithTax = parseFloat(waybill.receivableAmountWithTax) || 0;
      const amountWithoutTax = parseFloat(value) || 0;
      const taxAmount = Math.round((amountWithTax - amountWithoutTax) * 100) / 100;
      waybill.receivableTaxAmount = taxAmount.toFixed(2);
    }
    
    setReceivableFormData({ ...receivableFormData, receivables: newReceivables });
  };

  const handleReceivableSubmit = () => {
    if (!currentPaymentRecord) return;

    // 校验所有应收单号
    for (let i = 0; i < receivableFormData.receivables.length; i++) {
      if (!receivableFormData.receivables[i].receivableNo) {
        setReceivableErrorMessage(`第${i + 1}个应收单号不能为空`);
        return;
      }
    }

    // 校验应收单号唯一性（全局唯一）
    for (let i = 0; i < receivableFormData.receivables.length; i++) {
      const receivableNo = receivableFormData.receivables[i].receivableNo;
      
      // 在所有记录中查找该应收单号（排除当前编辑的应付单）
      const exists = paymentRecords.some(
        r => r.receivableRecords?.some(rr => rr.receivableNo === receivableNo) && r.id !== currentPaymentRecord.id
      );
      if (exists) {
        setReceivableErrorMessage(`应收单号 "${receivableNo}" 已存在，请修改`);
        return;
      }
    }

    // 校验应收单号在表单内不重复
    const receivableNos = receivableFormData.receivables.map(r => r.receivableNo);
    const hasDuplicates = receivableNos.length !== new Set(receivableNos).size;
    if (hasDuplicates) {
      setReceivableErrorMessage('表单内的应收单号不能重复');
      return;
    }

    // 校验所有运单号并检查唯一性
    for (let i = 0; i < receivableFormData.receivables.length; i++) {
      const waybills = receivableFormData.receivables[i].waybills;
      
      // 校验运单号不能为空
      const hasEmptyWaybill = waybills.some(w => !w.waybillNo);
      if (hasEmptyWaybill) {
        setReceivableErrorMessage(`第${i + 1}个应收单的运单号不能为空`);
        return;
      }
      
      // 校验同一应收单下运单号唯一性
      const waybillNos = waybills.map(w => w.waybillNo);
      const hasDuplicateWaybills = waybillNos.length !== new Set(waybillNos).size;
      if (hasDuplicateWaybills) {
        setReceivableErrorMessage(`第${i + 1}个应收单下的运单号不能重复`);
        return;
      }
    }

    // 构建应收单数据
    const receivableRecords = receivableFormData.receivables.map((receivable, rIndex) => {
      const waybills = receivable.waybills.map((w, wIndex) => ({
        id: `${Date.now()}-${rIndex}-${wIndex}`,
        waybillNo: w.waybillNo,
        settlementQuantity: parseFloat(w.settlementQuantity) || 0,
        receivableAmountWithTax: parseFloat(w.receivableAmountWithTax) || 0,
        receivableAmountWithoutTax: parseFloat(w.receivableAmountWithoutTax) || 0,
        receivableTaxAmount: parseFloat(w.receivableTaxAmount) || 0,
        serviceFeeAmountWithTax: parseFloat(w.serviceFeeAmountWithTax) || 0,
        serviceFeeAmountWithoutTax: parseFloat(w.serviceFeeAmountWithoutTax) || 0,
        serviceFeeTaxAmount: parseFloat(w.serviceFeeTaxAmount) || 0,
      }));

      const totals = {
        totalReceivableAmountWithTax: waybills.reduce((sum, w) => sum + w.receivableAmountWithTax, 0),
        totalReceivableAmountWithoutTax: waybills.reduce((sum, w) => sum + w.receivableAmountWithoutTax, 0),
        totalReceivableTaxAmount: waybills.reduce((sum, w) => sum + w.receivableTaxAmount, 0),
        totalServiceFeeAmountWithTax: waybills.reduce((sum, w) => sum + w.serviceFeeAmountWithTax, 0),
        totalServiceFeeAmountWithoutTax: waybills.reduce((sum, w) => sum + w.serviceFeeAmountWithoutTax, 0),
        totalServiceFeeTaxAmount: waybills.reduce((sum, w) => sum + w.serviceFeeTaxAmount, 0),
      };

      // 查找是否已有该应收单号的记录
      const existingRecord = currentPaymentRecord.receivableRecords?.find(
        r => r.receivableNo === receivable.receivableNo
      );

      return {
        receivableNo: receivable.receivableNo,
        waybills,
        ...totals,
        createdAt: existingRecord?.createdAt || new Date().toLocaleString('zh-CN'),
        updatedAt: new Date().toLocaleString('zh-CN'),
      };
    });

    setPaymentRecords(paymentRecords.map(r => 
      r.id === currentPaymentRecord.id 
        ? { ...r, receivableRecords }
        : r
    ));

    setIsReceivableDialogOpen(false);
    setCurrentPaymentRecord(null);
    setReceivableErrorMessage('');
    setReceivableFormData({
      receivables: [{
        receivableNo: '',
        waybills: [{
          waybillNo: '',
          settlementQuantity: '',
          receivableAmountWithTax: '',
          receivableAmountWithoutTax: '',
          receivableTaxAmount: '',
          serviceFeeAmountWithTax: '',
          serviceFeeAmountWithoutTax: '',
          serviceFeeTaxAmount: '',
          isManualEdit: false,
        }],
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
              <Button onClick={() => {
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
                  attachments: [],
                });
                setErrorMessage('');
                setUploadError('');
                setIsAddDialogOpen(true);
              }} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                新增
              </Button>
            </div>
          </div>

          {/* 数据表格 */}
          <div className="overflow-x-auto">
            {!isInitialized ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                <span className="ml-2 text-gray-500">加载中...</span>
              </div>
            ) : (
            <>
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="w-12"></TableHead>
                  <TableHead className="font-semibold">铁路应付单号</TableHead>
                  <TableHead className="font-semibold text-center">明细行数</TableHead>
                  <TableHead className="font-semibold text-right">应付含税金额合计</TableHead>
                  <TableHead className="font-semibold text-right">应付未税金额合计</TableHead>
                  <TableHead className="font-semibold text-right">应付税额合计</TableHead>
                  <TableHead className="font-semibold text-center">创建时间</TableHead>
                  <TableHead className="font-semibold text-center">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paymentRecords
                  .slice()
                  .sort((a, b) => {
                    // 按创建时间倒序排列
                    const timeA = new Date(a.createdAt || '').getTime();
                    const timeB = new Date(b.createdAt || '').getTime();
                    return timeB - timeA;
                  })
                  .map((record) => (
                  <React.Fragment key={record.id}>
                    {/* 主数据行 */}
                    <TableRow 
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
                      <TableCell className="text-center text-sm text-gray-600">
                        {record.createdAt}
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
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExportToExcel(record);
                            }}
                            className="p-1 hover:bg-purple-50 rounded text-purple-600"
                            title="导出Excel"
                          >
                            <Download className="h-4 w-4" />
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
                            {record.receivableRecords && record.receivableRecords.length > 0 && (
                              <div className="mt-6 space-y-4">
                                {record.receivableRecords.map((receivable, rIndex) => (
                                  <div key={rIndex} className="border border-gray-200 rounded-lg p-4 bg-white">
                                    <h4 className="text-sm font-semibold text-gray-700 mb-2">
                                      应收单号：{receivable.receivableNo}
                                    </h4>
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead className="font-medium" rowSpan={2}>运单号</TableHead>
                                          <TableHead className="font-medium text-center" rowSpan={2}>结算数量</TableHead>
                                          <TableHead className="font-medium text-center bg-blue-50" colSpan={3}>铁路运费（9%）</TableHead>
                                          <TableHead className="font-medium text-center bg-green-50" colSpan={3}>服务费（6%）</TableHead>
                                        </TableRow>
                                        <TableRow>
                                          <TableHead className="font-medium text-right bg-blue-50">应收含税金额</TableHead>
                                          <TableHead className="font-medium text-right bg-blue-50">应收未税金额</TableHead>
                                          <TableHead className="font-medium text-right bg-blue-50">应收税额</TableHead>
                                          <TableHead className="font-medium text-right bg-green-50">应收含税金额</TableHead>
                                          <TableHead className="font-medium text-right bg-green-50">应收未税金额</TableHead>
                                          <TableHead className="font-medium text-right bg-green-50">应收税额</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {receivable.waybills.map((waybill) => (
                                          <TableRow key={waybill.id} className="bg-white">
                                            <TableCell>{waybill.waybillNo}</TableCell>
                                            <TableCell className="text-center">{waybill.settlementQuantity}</TableCell>
                                            <TableCell className="text-right bg-blue-50">
                                              {formatAmount(waybill.receivableAmountWithTax)}
                                            </TableCell>
                                            <TableCell className="text-right bg-blue-50">
                                              {formatAmount(waybill.receivableAmountWithoutTax)}
                                            </TableCell>
                                            <TableCell className="text-right bg-blue-50">
                                              {formatAmount(waybill.receivableTaxAmount)}
                                            </TableCell>
                                            <TableCell className="text-right bg-green-50">
                                              {formatAmount(waybill.serviceFeeAmountWithTax)}
                                            </TableCell>
                                            <TableCell className="text-right bg-green-50">
                                              {formatAmount(waybill.serviceFeeAmountWithoutTax)}
                                            </TableCell>
                                            <TableCell className="text-right bg-green-50">
                                              {formatAmount(waybill.serviceFeeTaxAmount)}
                                            </TableCell>
                                          </TableRow>
                                        ))}
                                        {/* 合计行 */}
                                        <TableRow className="bg-gray-100 font-semibold">
                                          <TableCell>合计</TableCell>
                                          <TableCell className="text-center">
                                            {receivable.waybills.reduce((sum, w) => sum + w.settlementQuantity, 0).toLocaleString('zh-CN')}
                                          </TableCell>
                                          <TableCell className="text-right bg-blue-50">
                                            {formatAmount(receivable.totalReceivableAmountWithTax)}
                                          </TableCell>
                                          <TableCell className="text-right bg-blue-50">
                                            {formatAmount(receivable.totalReceivableAmountWithoutTax)}
                                          </TableCell>
                                          <TableCell className="text-right bg-blue-50">
                                            {formatAmount(receivable.totalReceivableTaxAmount)}
                                          </TableCell>
                                          <TableCell className="text-right bg-green-50">
                                            {formatAmount(receivable.totalServiceFeeAmountWithTax)}
                                          </TableCell>
                                          <TableCell className="text-right bg-green-50">
                                            {formatAmount(receivable.totalServiceFeeAmountWithoutTax)}
                                          </TableCell>
                                          <TableCell className="text-right bg-green-50">
                                            {formatAmount(receivable.totalServiceFeeTaxAmount)}
                                          </TableCell>
                                        </TableRow>
                                      </TableBody>
                                    </Table>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
            </>
            )}
          </div>
        </div>
      </main>

      {/* 新增对话框 */}
      <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
        setIsAddDialogOpen(open);
        if (!open) {
          setErrorMessage('');
          setUploadError('');
        }
      }}>
        <DialogContent className="w-auto min-w-[1000px] max-w-[95vw] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>新增应付单</DialogTitle>
            <DialogDescription>填写应付单信息及明细数据</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right"><span className="text-red-500">*</span> 应付单号</Label>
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
                <div className="flex items-center gap-2">
                  <Label className="text-base font-semibold">明细数据</Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,application/pdf"
                    multiple
                    onChange={handleInvoiceUpload}
                    className="hidden"
                  />
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="text-red-600 border-red-300 hover:bg-red-50"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> 识别中...</>
                    ) : (
                      <><Upload className="h-3 w-3 mr-1" /> 上传附件</>
                    )}
                  </Button>
                </div>
                <Button size="sm" variant="outline" onClick={handleAddDetail}>
                  <Plus className="h-3 w-3 mr-1" /> 添加明细
                </Button>
              </div>
              {uploadError && (
                <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-600">
                  {uploadError}
                </div>
              )}
              {/* 附件列表 */}
              {formData.attachments.length > 0 && (
                <div className="mb-2 p-2 bg-gray-50 border border-gray-200 rounded">
                  <div className="text-xs text-gray-500 mb-2">已上传附件 ({formData.attachments.length})：</div>
                  <div className="flex flex-wrap gap-2">
                    {formData.attachments.map((attachment) => (
                      <div key={attachment.id} className="flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 rounded text-sm">
                        <span className="max-w-[150px] truncate" title={attachment.name}>{attachment.name}</span>
                        <button
                          type="button"
                          onClick={() => handleViewAttachment(attachment.data)}
                          className="p-0.5 hover:bg-blue-50 rounded text-blue-600"
                          title="查看"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAttachment(attachment.id)}
                          className="p-0.5 hover:bg-red-50 rounded text-red-600"
                          title="删除"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* 合计行 */}
              <div className="bg-gray-100 p-3 rounded flex flex-wrap gap-6 items-center justify-start">
                <div className="text-right">
                  <span className="text-sm text-gray-600 mr-2">应付含税金额合计：</span>
                  <span className="font-semibold text-gray-900">
                    {formData.details.reduce((sum, d) => sum + (parseFloat(d.payableAmountWithTax) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-600 mr-2">应付未税金额合计：</span>
                  <span className="font-semibold text-gray-900">
                    {formData.details.reduce((sum, d) => sum + (parseFloat(d.payableAmountWithoutTax) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-600 mr-2">应付税额合计：</span>
                  <span className="font-semibold text-gray-900">
                    {formData.details.reduce((sum, d) => sum + (parseFloat(d.payableTaxAmount) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
              <div className="space-y-3">
                {formData.details.map((detail, index) => (
                  <div key={index} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex gap-3 items-end">
                      <div className="w-12 flex-shrink-0 flex items-end justify-center">
                        <span className="text-lg font-semibold text-gray-700">{index + 1}</span>
                      </div>
                      <div className="flex-1 min-w-[150px]">
                        <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 发票类型</Label>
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
                        <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 税率</Label>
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
                        <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 应付含税金额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={detail.payableAmountWithTax}
                          onChange={(e) => handleDetailChange(index, 'payableAmountWithTax', e.target.value)}
                          placeholder="输入金额"
                        />
                      </div>
                      <div className="flex-1 min-w-[140px]">
                        <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 应付未税金额</Label>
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
        if (!open) {
          setErrorMessage('');
          setUploadError('');
        }
      }}>
        <DialogContent className="w-auto min-w-[1000px] max-w-[95vw] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>编辑应付单</DialogTitle>
            <DialogDescription>修改应付单信息及明细数据</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right"><span className="text-red-500">*</span> 应付单号</Label>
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
                <div className="flex items-center gap-2">
                  <Label className="text-base font-semibold">明细数据</Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,application/pdf"
                    multiple
                    onChange={handleInvoiceUpload}
                    className="hidden"
                  />
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="text-red-600 border-red-300 hover:bg-red-50"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> 识别中...</>
                    ) : (
                      <><Upload className="h-3 w-3 mr-1" /> 上传附件</>
                    )}
                  </Button>
                </div>
                <Button size="sm" variant="outline" onClick={handleAddDetail}>
                  <Plus className="h-3 w-3 mr-1" /> 添加明细
                </Button>
              </div>
              {uploadError && (
                <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-600">
                  {uploadError}
                </div>
              )}
              {/* 附件列表 */}
              {formData.attachments.length > 0 && (
                <div className="mb-2 p-2 bg-gray-50 border border-gray-200 rounded">
                  <div className="text-xs text-gray-500 mb-2">已上传附件 ({formData.attachments.length})：</div>
                  <div className="flex flex-wrap gap-2">
                    {formData.attachments.map((attachment) => (
                      <div key={attachment.id} className="flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 rounded text-sm">
                        <span className="max-w-[150px] truncate" title={attachment.name}>{attachment.name}</span>
                        <button
                          type="button"
                          onClick={() => handleViewAttachment(attachment.data)}
                          className="p-0.5 hover:bg-blue-50 rounded text-blue-600"
                          title="查看"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAttachment(attachment.id)}
                          className="p-0.5 hover:bg-red-50 rounded text-red-600"
                          title="删除"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* 合计行 */}
              <div className="bg-gray-100 p-3 rounded flex flex-wrap gap-6 items-center justify-start">
                <div className="text-right">
                  <span className="text-sm text-gray-600 mr-2">应付含税金额合计：</span>
                  <span className="font-semibold text-gray-900">
                    {formData.details.reduce((sum, d) => sum + (parseFloat(d.payableAmountWithTax) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-600 mr-2">应付未税金额合计：</span>
                  <span className="font-semibold text-gray-900">
                    {formData.details.reduce((sum, d) => sum + (parseFloat(d.payableAmountWithoutTax) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-600 mr-2">应付税额合计：</span>
                  <span className="font-semibold text-gray-900">
                    {formData.details.reduce((sum, d) => sum + (parseFloat(d.payableTaxAmount) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
              <div className="space-y-3">
                {formData.details.map((detail, index) => (
                  <div key={index} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex gap-3 items-end">
                      <div className="w-12 flex-shrink-0 flex items-end justify-center">
                        <span className="text-lg font-semibold text-gray-700">{index + 1}</span>
                      </div>
                      <div className="flex-1 min-w-[150px]">
                        <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 发票类型</Label>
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
                        <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 税率</Label>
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
                        <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 应付含税金额</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={detail.payableAmountWithTax}
                          onChange={(e) => handleDetailChange(index, 'payableAmountWithTax', e.target.value)}
                          placeholder="输入金额"
                        />
                      </div>
                      <div className="flex-1 min-w-[140px]">
                        <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 应付未税金额</Label>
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

      {/* 附件预览弹窗 */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>附件预览</DialogTitle>
          </DialogHeader>
          {previewImage && (
            <div className="flex justify-center">
              {previewImage.startsWith('data:application/pdf') ? (
                <iframe src={previewImage} className="w-full h-[70vh]" title="PDF预览" />
              ) : (
                <img src={previewImage} alt="附件预览" className="max-w-full max-h-[70vh] object-contain" />
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewImage(null)}>关闭</Button>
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
        <DialogContent className="w-auto min-w-[900px] max-w-[95vw] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>应收计算</DialogTitle>
            <DialogDescription>
              应付单号：{currentPaymentRecord?.paymentNo}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {receivableErrorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{receivableErrorMessage}</p>
              </div>
            )}
            
            {/* 总计区域 */}
            {currentPaymentRecord && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <h4 className="text-sm font-semibold text-amber-800 mb-3">总计</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">结算数量总计</Label>
                    <div className="text-lg font-bold text-gray-900">
                      {receivableFormData.receivables.reduce(
                        (sum, r) => sum + r.waybills.reduce((s, w) => s + (parseFloat(w.settlementQuantity) || 0), 0),
                        0
                      ).toLocaleString('zh-CN')}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">铁路运费应收含税金额总计（9%）</Label>
                    <div className="text-lg font-bold text-gray-900">
                      {calculateTotalReceivableAmountWithTax().toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">服务费应收含税金额总计（6%）</Label>
                    <div className="text-lg font-bold text-gray-900">
                      {calculateServiceFeeTotal().toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* 应收单列表 */}
            <div className="space-y-4">
              {receivableFormData.receivables.map((receivable, receivableIndex) => (
                <div key={receivableIndex} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  {/* 应收单号 */}
                  <div className="flex items-center gap-4 mb-4">
                    <div className="flex-1 grid grid-cols-4 items-center gap-4">
                      <Label className="text-right font-semibold"><span className="text-red-500">*</span> 铁路应收单号</Label>
                      <Input
                        className="col-span-3"
                        value={receivable.receivableNo}
                        onChange={(e) => handleReceivableNoChange(receivableIndex, e.target.value)}
                        placeholder="输入应收单号"
                      />
                    </div>
                    {receivableFormData.receivables.length > 1 && (
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => handleRemoveReceivable(receivableIndex)}
                        className="text-red-600 hover:bg-red-50 flex-shrink-0"
                      >
                        删除应收单
                      </Button>
                    )}
                  </div>
                  
                  {/* 运单明细 */}
                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center mb-3">
                      <Label className="text-sm font-semibold">运单明细</Label>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleAddWaybill(receivableIndex)}
                      >
                        <Plus className="h-3 w-3 mr-1" /> 添加运单
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {receivable.waybills.map((waybill, waybillIndex) => (
                        <div key={waybillIndex} className="p-3 bg-white rounded-lg">
                          <div className="grid grid-cols-1 gap-3">
                            {/* 第一行：运单号、结算数量 */}
                            <div className="flex gap-3 items-end">
                              <div className="flex-1 min-w-[150px]">
                                <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 运单号</Label>
                                <Input
                                  value={waybill.waybillNo}
                                  onChange={(e) => handleWaybillChange(receivableIndex, waybillIndex, 'waybillNo', e.target.value)}
                                  placeholder="输入运单号"
                                />
                              </div>
                              <div className="w-28">
                                <Label className="text-xs text-gray-500"><span className="text-red-500">*</span> 结算数量</Label>
                                <Input
                                  type="number"
                                  step="1"
                                  value={waybill.settlementQuantity}
                                  onChange={(e) => handleWaybillChange(receivableIndex, waybillIndex, 'settlementQuantity', e.target.value)}
                                  placeholder="数量"
                                />
                              </div>
                              {receivable.waybills.length > 1 && (
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  onClick={() => handleRemoveWaybill(receivableIndex, waybillIndex)}
                                  className="text-red-600 hover:bg-red-50 flex-shrink-0"
                                >
                                  删除
                                </Button>
                              )}
                            </div>
                            {/* 第二行：铁路运费 */}
                            <div className="flex gap-3 items-end bg-blue-50 p-2 rounded">
                              <div className="w-20 flex-shrink-0">
                                <Label className="text-xs text-gray-500">税率</Label>
                                <Input
                                  value="9%"
                                  disabled
                                  className="bg-gray-100 text-center"
                                />
                              </div>
                              <div className="flex-1 min-w-[120px]">
                                <Label className="text-xs text-gray-500">铁路运费-应收含税金额</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={waybill.receivableAmountWithTax}
                                  placeholder="自动计算"
                                  className="bg-gray-100"
                                  disabled
                                />
                              </div>
                              <div className="flex-1 min-w-[120px]">
                                <Label className="text-xs text-gray-500">铁路运费-应收未税金额</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={waybill.receivableAmountWithoutTax}
                                  placeholder="自动计算"
                                  className="bg-gray-100"
                                  disabled
                                />
                              </div>
                              <div className="flex-1 min-w-[120px]">
                                <Label className="text-xs text-gray-500">铁路运费-应收税额</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={waybill.receivableTaxAmount}
                                  readOnly
                                  className="bg-gray-100"
                                  placeholder="自动计算"
                                />
                              </div>
                            </div>
                            {/* 第三行：服务费 */}
                            <div className="flex gap-3 items-end bg-green-50 p-2 rounded">
                              <div className="w-20 flex-shrink-0">
                                <Label className="text-xs text-gray-500">税率</Label>
                                <Input
                                  value="6%"
                                  disabled
                                  className="bg-gray-100 text-center"
                                />
                              </div>
                              <div className="flex-1 min-w-[120px]">
                                <Label className="text-xs text-gray-500">服务费-应收含税金额</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={waybill.serviceFeeAmountWithTax}
                                  placeholder="自动计算"
                                  className="bg-gray-100"
                                  disabled
                                />
                              </div>
                              <div className="flex-1 min-w-[120px]">
                                <Label className="text-xs text-gray-500">服务费-应收未税金额</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={waybill.serviceFeeAmountWithoutTax}
                                  placeholder="自动计算"
                                  className="bg-gray-100"
                                  disabled
                                />
                              </div>
                              <div className="flex-1 min-w-[120px]">
                                <Label className="text-xs text-gray-500">服务费-应收税额</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={waybill.serviceFeeTaxAmount}
                                  readOnly
                                  className="bg-gray-100"
                                  placeholder="自动计算"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                      
                      {/* 合计行 */}
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="grid grid-cols-1 gap-3">
                          {/* 第一行：运单数量、结算数量合计 */}
                          <div className="flex gap-3 items-center">
                            <div className="w-24 flex-shrink-0">
                              <Label className="text-xs text-gray-500">合计</Label>
                              <div className="font-semibold text-gray-900">共 {receivable.waybills.length} 条</div>
                            </div>
                            <div className="flex-1">
                              <Label className="text-xs text-gray-500">结算数量合计</Label>
                              <div className="font-semibold text-gray-900">
                                {receivable.waybills.reduce((sum, w) => sum + (parseFloat(w.settlementQuantity) || 0), 0).toLocaleString('zh-CN')}
                              </div>
                            </div>
                          </div>
                          {/* 第二行：铁路运费合计 */}
                          <div className="flex gap-3 items-center bg-blue-50 p-2 rounded">
                            <div className="w-20 flex-shrink-0">
                              <Label className="text-xs text-gray-500">税率</Label>
                              <div className="font-semibold text-gray-900 text-center">9%</div>
                            </div>
                            <div className="flex-1 min-w-[120px]">
                              <Label className="text-xs text-gray-500">铁路运费-应收含税金额合计</Label>
                              <div className="font-semibold text-gray-900">
                                {receivable.waybills.reduce((sum, w) => sum + (parseFloat(w.receivableAmountWithTax) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </div>
                            </div>
                            <div className="flex-1 min-w-[120px]">
                              <Label className="text-xs text-gray-500">铁路运费-应收未税金额合计</Label>
                              <div className="font-semibold text-gray-900">
                                {receivable.waybills.reduce((sum, w) => sum + (parseFloat(w.receivableAmountWithoutTax) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </div>
                            </div>
                            <div className="flex-1 min-w-[120px]">
                              <Label className="text-xs text-gray-500">铁路运费-应收税额合计</Label>
                              <div className="font-semibold text-gray-900">
                                {receivable.waybills.reduce((sum, w) => sum + (parseFloat(w.receivableTaxAmount) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </div>
                            </div>
                          </div>
                          {/* 第三行：服务费合计 */}
                          <div className="flex gap-3 items-center bg-green-50 p-2 rounded">
                            <div className="w-20 flex-shrink-0">
                              <Label className="text-xs text-gray-500">税率</Label>
                              <div className="font-semibold text-gray-900 text-center">6%</div>
                            </div>
                            <div className="flex-1 min-w-[120px]">
                              <Label className="text-xs text-gray-500">服务费-应收含税金额合计</Label>
                              <div className="font-semibold text-gray-900">
                                {receivable.waybills.reduce((sum, w) => sum + (parseFloat(w.serviceFeeAmountWithTax) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </div>
                            </div>
                            <div className="flex-1 min-w-[120px]">
                              <Label className="text-xs text-gray-500">服务费-应收未税金额合计</Label>
                              <div className="font-semibold text-gray-900">
                                {receivable.waybills.reduce((sum, w) => sum + (parseFloat(w.serviceFeeAmountWithoutTax) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </div>
                            </div>
                            <div className="flex-1 min-w-[120px]">
                              <Label className="text-xs text-gray-500">服务费-应收税额合计</Label>
                              <div className="font-semibold text-gray-900">
                                {receivable.waybills.reduce((sum, w) => sum + (parseFloat(w.serviceFeeTaxAmount) || 0), 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* 添加应收单按钮 */}
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleAddReceivable}
              className="w-full"
            >
              <Plus className="h-3 w-3 mr-1" /> 添加应收单
            </Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReceivableDialogOpen(false)}>取消</Button>
            <Button 
              onClick={() => {
                const updatedReceivables = autoCalculateReceivableAmounts(receivableFormData.receivables);
                setReceivableFormData({ ...receivableFormData, receivables: updatedReceivables });
              }} 
              className="bg-blue-600 hover:bg-blue-700"
            >
              应收计算
            </Button>
            <Button onClick={handleReceivableSubmit} className="bg-green-600 hover:bg-green-700">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
