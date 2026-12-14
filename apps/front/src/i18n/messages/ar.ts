import type { Messages } from "@i18n/types/messages.types";

const ar = {
  metadata: {
    title: "GiftCard",
    description: "تقييم تقني لتطبيق محفظة رقمية.",
  },
  home: {
    title: "مرحبًا بك في GiftCard",
    description: "يجري إعداد تطبيق المحفظة الرقمية.",
  },
  localeSwitcher: {
    label: "اللغة",
  },
  errors: {
    network: "تعذّر الاتصال بالخادم.",
    contactSupport: "يُرجى المحاولة مرة أخرى أو التواصل مع الدعم.",
    codes: {
      UNAUTHENTICATED: "يُرجى تسجيل الدخول للمتابعة.",
      INVALID_CREDENTIALS: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      INVALID_SESSION: "انتهت صلاحية جلستك. يُرجى تسجيل الدخول مرة أخرى.",
      INVALID_TOKEN: "رمز المصادقة غير صالح أو منتهي الصلاحية.",
      FORBIDDEN: "ليست لديك صلاحية لتنفيذ هذا الإجراء.",
      CSRF_INVALID:
        "تعذّر التحقق من طلبك. يُرجى تحديث الصفحة والمحاولة مرة أخرى.",
      DEMO_DISABLED: "عمليات الشحن التجريبية متوقفة.",
      INSUFFICIENT_ROLE: "دورك لا يسمح بهذه العملية.",
      INVALID_ROLE: "الدور المحدد غير صالح.",
      NOT_FOUND: "لم يتم العثور على المورد المطلوب.",
      USER_NOT_FOUND: "لم يتم العثور على المستخدم.",
      RECORD_NOT_FOUND: "لم يتم العثور على السجل.",
      RECIPIENT_UNAVAILABLE: "لا يمكن لهذا المستلم استقبال الأموال.",
      CONFLICT: "يتعارض هذا الإجراء مع بيانات موجودة.",
      IDEMPOTENCY_CONFLICT: "سبق استخدام مفتاح هذا الطلب مع بيانات مختلفة.",
      LIMIT_EXCEEDED: "يتجاوز هذا المبلغ الحد المسموح به.",
      INSUFFICIENT_FUNDS: "رصيدك غير كافٍ لهذا المبلغ.",
      BALANCE_LIMIT: "لا تتسع محفظة المستلم لهذا المبلغ.",
      DUPLICATE_ENTRY: "هذا العنصر موجود بالفعل.",
      EMAIL_ALREADY_EXISTS: "هذا البريد الإلكتروني مستخدم بالفعل.",
      EMAIL_UNAVAILABLE: "لا يمكن استخدام هذا البريد الإلكتروني.",
      USERNAME_TAKEN: "اسم المستخدم هذا محجوز بالفعل.",
      BAD_USER_INPUT: "يُرجى التحقق من البيانات المُدخلة.",
      VALIDATION_ERROR: "حقل واحد أو أكثر غير صالح.",
      REQUIRED_FIELD: "هذا الحقل مطلوب.",
      INVALID_FORMAT: "التنسيق غير صالح.",
      INVALID_AMOUNT: "أدخل مبلغًا صالحًا.",
      INVALID_FILTER: "مرشّح واحد أو أكثر غير صالح.",
      SELF_TRANSFER: "لا يمكنك إرسال الأموال إلى نفسك.",
      IDEMPOTENCY_KEY_REQUIRED: "يلزم إرسال ترويسة Idempotency-Key صالحة.",
      TOO_MANY_REQUESTS: "طلبات كثيرة جدًا. يُرجى المحاولة لاحقًا.",
      RATE_LIMITED: "طلبات كثيرة جدًا. يُرجى المحاولة لاحقًا.",
      RATE_LIMIT_EXCEEDED: "تم تجاوز الحد المسموح به من الطلبات.",
      INTERNAL_SERVER_ERROR: "حدث خطأ ما. يُرجى المحاولة لاحقًا.",
      DATABASE_ERROR: "حدث خطأ في قاعدة البيانات.",
      RETRY_LATER: "الخدمة مشغولة. يُرجى المحاولة مرة أخرى.",
      UNKNOWN: "حدث خطأ غير متوقع.",
    },
  },
} satisfies Messages;

export default ar;
