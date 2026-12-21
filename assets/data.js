/* كل الأرقام الرسمية في مكان واحد.
   لو الحكومة غيّرت رقم، عدّل هنا وبس، وحدّث تاريخ المراجعة والمصدر. */
(function (root) {
  var DATA = {
    reviewed: '2026-12-18',
    reviewedAr: '21 ديسمبر 2026',

    // أسعار الكهرباء للاستخدام المنزلي — بيان وزارة الكهرباء 1 أغسطس 2026
    electricity: {
      effectiveAr: '1 أغسطس 2026',
      slabs: [
        { upTo: 50,    price: 0.68, fee: 1,  name: 'الشريحة الأولى' },
        { upTo: 100,   price: 0.87, fee: 2,  name: 'الشريحة التانية' },
        { upTo: 200,   price: 1.06, fee: 6,  name: 'الشريحة التالتة' },
        { upTo: 350,   price: 1.74, fee: 11, name: 'الشريحة الرابعة' },
        { upTo: 650,   price: 2.18, fee: 15, name: 'الشريحة الخامسة' },
        { upTo: 1000,  price: 2.35, fee: 25, name: 'الشريحة السادسة' },
        { upTo: Infinity, price: 2.89, fee: 40, name: 'الشريحة السابعة' }
      ]
    },

    // الغاز الطبيعي المنزلي — قرار لجنة تسعير المنتجات البترولية مارس 2026 (سارٍ حتى ديسمبر 2026)
    gas: {
      effectiveAr: 'مارس 2026',
      slabs: [
        { upTo: 30, price: 6,  name: 'الشريحة الأولى' },
        { upTo: 60, price: 8,  name: 'الشريحة التانية' },
        { upTo: Infinity, price: 12, name: 'الشريحة التالتة' }
      ]
    },


    // كهربا المحلات التجارية — جدول جهاز تنظيم مرفق الكهرباء (تعريفة أبريل 2026)
    shopElectricity: {
      effectiveAr: 'أبريل 2026',
      slabs: [
        { upTo: 100, price: 1.62, fee: 5, name: 'الشريحة الأولى' },
        { upTo: 250, price: 2.16, fee: 15, name: 'الشريحة التانية' },
        { upTo: 600, price: 2.64, fee: 20, name: 'الشريحة التالتة' },
        { upTo: 1000, price: 2.74, fee: 25, name: 'الشريحة الرابعة' },
        { upTo: Infinity, price: 2.79, fee: 40, name: 'الشريحة الخامسة' }
      ]
    },

    // المرتب — قانون الضريبة على الدخل 91 لسنة 2005 بعد تعديل القانون 7 لسنة 2024
    salary: {
      personalExemption: 20000,
      brackets: [
        { upTo: 40000,   rate: 0.00 },
        { upTo: 55000,   rate: 0.10 },
        { upTo: 70000,   rate: 0.15 },
        { upTo: 200000,  rate: 0.20 },
        { upTo: 400000,  rate: 0.225 },
        { upTo: 1200000, rate: 0.25 },
        { upTo: Infinity, rate: 0.275 }
      ],
      // من يناير 2027: حصة العامل 11.5٪ (مادة 19 من قانون 148 لسنة 2019 — زيادة 1٪ مناصفة بين العامل وصاحب العمل).
      // حدود أجر الاشتراك 3,200 – 19,300 ج.م من يناير 2027 (مذكرة الهيئة القومية للتأمين الاجتماعي، نوفمبر 2026).
      // الحد الأدنى للأجور بالقطاع الخاص 8,500 ج.م من 1 يناير 2027 (المجلس القومي للأجور، 15 نوفمبر 2026).
      insurance: {
        employeeRate: 0.115,
        employerRate: 0.1925,
        minWage: 3200,
        maxWage: 19300
      },
      minimumWage: 8500,
      effectiveFromAr: 'يناير 2027',
      specialScheduleAbove: 600000
    },



    // إقرار ضريبة القيمة المضافة — قانون 67 لسنة 2016 (السعر العام 14٪)
    // الضريبة الإضافية 1.5٪ من الضريبة غير المدفوعة عن كل شهر أو جزء منه (تعريفات القانون).
    vatReturn: {
      rate: 14,
      additionalPerMonth: 0.015,
      deadlineAr: 'الشهر التالي لانتهاء الفترة'
    },

    // الخصم من المنبع (الخصم تحت حساب الضريبة) — المادة 59 من قانون 91 لسنة 2005
    // وقرار وزير المالية 405 لسنة 2018 (الوقائع المصرية العدد 195 تابع ب، 1 سبتمبر 2018).
    // الحد: يزيد على 300 جنيه للتعاملات العادية، و100 جنيه لأتعاب المهن غير التجارية (المادة 70).
    withholding: {
      effectiveAr: 'قرار 405 لسنة 2018',
      vatRate: 14,
      rates: [
        { key: 'supplies',   label: 'توريدات ومقاولات ومشتريات', rate: 1, threshold: 300 },
        { key: 'services',   label: 'خدمات',                     rate: 3, threshold: 300 },
        { key: 'commission', label: 'عمولة أو سمسرة',             rate: 5, threshold: 300 },
        { key: 'profession', label: 'أتعاب مهن غير تجارية',       rate: 5, threshold: 100 }
      ]
    },

    // زكاة المال — دار الإفتاء المصرية: النصاب 85 جرام ذهب عيار 21، والمقدار ربع العشر
    zakat: {
      nisabGoldGrams: 85,
      karat: 21,
      rate: 0.025,
      rateLabel: '2.5٪ (ربع العشر)'
    },

    // أمثلة محسوبة من حاسبة الشركة القابضة لمياه الشرب (منزلي، مخدوم، وحدة واحدة) — 18 ديسمبر 2026
    waterExamples: [
      { m3: 10, water: 20.00, sanitation: 16.00, fees: 5.00, total: 42.00 },
      { m3: 25, water: 78.50, sanitation: 62.80, fees: 12.00, total: 155.50 },
      { m3: 30, water: 102.25, sanitation: 81.80, fees: 12.00, total: 198.50 },
      { m3: 35, water: 175.00, sanitation: 140.00, fees: 15.00, total: 332.50 }
    ]
  };

  root.DATA = DATA;
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
