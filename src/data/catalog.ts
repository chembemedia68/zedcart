import type {
  CategoryId,
  FeatureItem,
  OrderRecord,
  Product,
  ShippingZone,
} from '../types/marketplace';

export const ASSETS = {
  heroDelivery: '/src/assets/images/hero_lusaka_delivery_1797633438857.jpg',
  catPhones: '/src/assets/images/cat_phones_accessories_1797633437158.jpg',
  catHome: '/src/assets/images/cat_home_kitchen_1797633439278.jpg',
  catFashion: '/src/assets/images/cat_fashion_footwear_1797633438227.jpg',
  prodPowerBank: '/src/assets/images/prod_power_bank_1797633438727.jpg',
  prodSolarSystem: '/src/assets/images/prod_solar_system_1797633438734.jpg',
};

export const CATEGORIES: {
  id: Exclude<CategoryId, 'all'>;
  title: string;
  subtitle: string;
  itemCount: number;
  image: string;
}[] = [
  {
    id: 'phones',
    title: 'Phones & Accessories',
    subtitle: 'Latest smartphones & high-capacity power banks.',
    itemCount: 3,
    image: ASSETS.catPhones,
  },
  {
    id: 'home',
    title: 'Home & Kitchen',
    subtitle: 'Smart appliances for your home.',
    itemCount: 2,
    image: ASSETS.catHome,
  },
  {
    id: 'fashion',
    title: 'Fashion & Footwear',
    subtitle: 'Contemporary style crafted for everyday wear.',
    itemCount: 1,
    image: ASSETS.catFashion,
  },
  {
    id: 'solar',
    title: 'Power & Solar',
    subtitle: 'Reliable backup lighting and inverter kits.',
    itemCount: 2,
    image: ASSETS.prodSolarSystem,
  },
];

export const SHIPPING_ZONES: ShippingZone[] = [
  {
    id: 'lusaka',
    label: 'Lusaka Deliveries',
    subtitle: 'Same-day courier across Rhodes Park, Kabulonga, Woodlands & CBD',
    cost: 35,
    freeOver: 1000,
    eta: 'Under 4 hours',
  },
  {
    id: 'copperbelt',
    label: 'Copperbelt (Kitwe / Ndola)',
    subtitle: 'Insured next-day hub courier with SMS handoff code',
    cost: 60,
    eta: '1–2 days',
  },
  {
    id: 'provinces',
    label: 'Provinces (Nationwide)',
    subtitle: 'Livingstone, Chipata, Kabwe, Kasama, Solwezi & Mansa',
    cost: 85,
    eta: '2–3 days',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'calus-powerbank-30k',
    brand: 'Calus',
    name: '30,000mAh Power Bank',
    category: 'phones',
    categoryLabel: 'Phones & Accessories',
    price: 450,
    originalPrice: 600,
    badgeText: '-25% off',
    isHotDeal: true,
    rating: 4.9,
    reviewCount: 142,
    inStock: true,
    warranty: '12-Month Local Warranty',
    description:
      'High-capacity 30,000mAh fast-charging power bank with a crisp digital LED percentage display and braided USB-C cable. Charges most smartphones up to 6 times through load-shedding or long travel.',
    highlights: [
      '22.5W fast output with dual USB-A and USB-C PD ports',
      'Digital percentage display with surge protection',
      'Includes braided USB-C charging cable in the box',
    ],
    specs: {
      'Power / Capacity': '30,000mAh · 22.5W PD',
      'Connectivity / Ports': '2× USB-A, 1× USB-C',
      'Material / Finish': 'Matte polycarbonate shell',
      'Dimensions / Size': '168 × 82 × 32 mm',
      'In the Box': 'Power bank, braided USB-C cable',
      'Lusaka Delivery': 'Same-day (K35)',
    },
    variants: [
      { label: 'Matte Black' },
      { label: 'Deep Slate' },
    ],
    imageUrl: ASSETS.prodPowerBank,
  },
  {
    id: 'ergolite-laptop-stand',
    brand: 'ErgoLite',
    name: 'Portable Laptop Stand',
    category: 'phones',
    categoryLabel: 'Phones & Accessories',
    price: 350,
    originalPrice: 450,
    badgeText: 'Sale',
    isHotDeal: true,
    rating: 4.8,
    reviewCount: 89,
    inStock: true,
    warranty: '6-Month Replacement Guarantee',
    description:
      'Precision-milled anodized aluminum folding stand with 6 height adjustments. Keeps laptops cool during full workdays at home or the office and slips flat into any backpack.',
    highlights: [
      'Supports 10" to 17" laptops up to 8 kg',
      'Non-slip silicone pads protect desk and chassis',
      'Folds flat to 18 mm thickness with travel pouch',
    ],
    specs: {
      'Power / Capacity': 'Passive cooling (up to 8 kg load)',
      'Connectivity / Ports': 'Fits 10"–17" laptops & tablets',
      'Material / Finish': 'Anodized aluminum alloy',
      'Dimensions / Size': '255 × 45 × 18 mm (folded)',
      'In the Box': 'Folding stand, soft travel pouch',
      'Lusaka Delivery': 'Same-day (K35)',
    },
    variants: [
      { label: 'Brushed Silver' },
      { label: 'Space Grey' },
    ],
    artworkId: 'laptop-stand',
  },
  {
    id: 'condere-solar-system',
    brand: 'Condere',
    name: 'Solar Lighting System',
    category: 'solar',
    categoryLabel: 'Power & Solar',
    price: 899,
    isHotDeal: true,
    rating: 4.9,
    reviewCount: 214,
    inStock: true,
    warranty: '18-Month Solar Warranty',
    description:
      'Complete plug-and-play home solar kit with a weatherproof monocrystalline panel, high-capacity rechargeable control unit, and three warm-white hanging LED bulbs plus USB phone charging.',
    highlights: [
      'Up to 18 hours of runtime across 3 bright LED bulbs',
      'Dual USB outputs charge phones and small radios',
      'Weather-sealed panel with 4-metre rooftop cable',
    ],
    specs: {
      'Power / Capacity': '18 hrs runtime · 3 LED bulbs',
      'Connectivity / Ports': '2× USB charging, 3× DC bulb ports',
      'Material / Finish': 'Monocrystalline glass & ABS unit',
      'Dimensions / Size': '4 m rooftop panel cable',
      'In the Box': 'Solar panel, control box, 3 LED bulbs',
      'Lusaka Delivery': 'Same-day (K35)',
    },
    variants: [
      { label: '3-Bulb Kit (Standard)' },
      { label: '5-Bulb Kit (+K250)', priceDelta: 250 },
    ],
    imageUrl: ASSETS.prodSolarSystem,
  },
  {
    id: 'aurora-dual-sim-128',
    brand: 'ZedMobile',
    name: 'Pro Dual-SIM Smartphone 128GB',
    category: 'phones',
    categoryLabel: 'Phones & Accessories',
    price: 4250,
    originalPrice: 4699,
    badgeText: 'In Stock',
    rating: 4.7,
    reviewCount: 64,
    inStock: true,
    warranty: '12-Month Manufacturer Warranty',
    description:
      'Unlocked 4G LTE dual-SIM smartphone built for MTN and Airtel Zambia networks. Features a bright 6.6-inch OLED screen, 5,000mAh all-day battery, and crisp triple rear camera array.',
    highlights: [
      'Unlocked Dual-SIM compatible with all Zambian networks',
      '5,000mAh battery with 30W fast wall adapter included',
      '6GB RAM / 128GB storage (expandable via microSD)',
    ],
    specs: {
      'Power / Capacity': '5,000mAh · 30W fast charge',
      'Connectivity / Ports': 'Dual-SIM 4G LTE, USB-C, microSD',
      'Material / Finish': 'Matte glass & aluminum frame',
      'Dimensions / Size': '6.6" OLED display',
      'In the Box': 'Phone, 30W charger, cable, case',
      'Lusaka Delivery': 'Free same-day',
    },
    variants: [
      { label: 'Slate Blue · 128GB' },
      { label: 'Graphite Black · 256GB (+K650)', priceDelta: 650 },
    ],
    imageUrl: ASSETS.catPhones,
  },
  {
    id: 'cozyair-digital-fryer',
    brand: 'CozyAir',
    name: 'Digital Air Fryer 5.5L',
    category: 'home',
    categoryLabel: 'Home & Kitchen',
    price: 1290,
    originalPrice: 1490,
    badgeText: 'Free Lusaka Delivery',
    rating: 4.8,
    reviewCount: 118,
    inStock: true,
    warranty: '12-Month Local Warranty',
    description:
      'Family-sized 5.5-litre matte charcoal air fryer with one-touch digital temperature presets. Uses up to 85% less oil and cooks faster than a conventional oven while keeping countertops neat.',
    highlights: [
      '1,500W rapid circulation basket fits whole chicken',
      'Dishwasher-safe non-stick ceramic-coated drawer',
      'Qualifies automatically for free Lusaka delivery',
    ],
    specs: {
      'Power / Capacity': '1,500W · 5.5L basket',
      'Connectivity / Ports': '220–240V AC · 8 digital presets',
      'Material / Finish': 'Matte charcoal & ceramic non-stick',
      'Dimensions / Size': '295 × 295 × 330 mm',
      'In the Box': 'Air fryer, crisper tray, recipe card',
      'Lusaka Delivery': 'Free same-day',
    },
    variants: [
      { label: 'Matte Charcoal · 5.5L' },
      { label: 'Matte Charcoal · 7.0L (+K320)', priceDelta: 320 },
    ],
    imageUrl: ASSETS.catHome,
    imagePosition: 'object-left',
  },
  {
    id: 'atelier-pour-kettle',
    brand: 'Kafue Home',
    name: 'Brushed Steel Pour-Over Kettle',
    category: 'home',
    categoryLabel: 'Home & Kitchen',
    price: 540,
    rating: 4.7,
    reviewCount: 51,
    inStock: true,
    warranty: '12-Month Local Warranty',
    description:
      'Precision gooseneck electric kettle in food-grade brushed stainless steel with auto shut-off and boil-dry protection. Ideal for tea, pour-over coffee, and fast morning prep.',
    highlights: [
      '1.2-litre capacity boils in under 3 minutes',
      'Cool-touch ergonomic handle and steady pour spout',
      '360-degree cordless base with hidden cord wrap',
    ],
    specs: {
      'Power / Capacity': '1,200W · 1.2L capacity',
      'Connectivity / Ports': '360° cordless AC power base',
      'Material / Finish': '304 brushed stainless steel',
      'Dimensions / Size': '210 × 155 × 225 mm',
      'In the Box': 'Kettle, cordless base, manual',
      'Lusaka Delivery': 'Same-day (K35)',
    },
    variants: [
      { label: 'Brushed Steel' },
      { label: 'Matte Black (+K40)', priceDelta: 40 },
    ],
    artworkId: 'kettle',
  },
  {
    id: 'lusaka-field-jacket',
    brand: 'Kopa Studio',
    name: 'Woven-Trim Utility Jacket',
    category: 'fashion',
    categoryLabel: 'Fashion & Footwear',
    price: 780,
    originalPrice: 920,
    badgeText: 'Limited Run',
    rating: 4.9,
    reviewCount: 47,
    inStock: true,
    warranty: '7-Day Easy Size Exchange',
    description:
      'Tailored heavy cotton-twill overshirt jacket finished with subtle Zambian geometric woven pocket trims. Designed for crisp Lusaka evenings and versatile smart-casual wear.',
    highlights: [
      '100% breathable combed cotton twill',
      'Hand-finished geometric woven pocket detailing',
      'Relaxed tailored fit — true to size',
    ],
    specs: {
      'Power / Capacity': 'All-season weight (280 gsm)',
      'Connectivity / Ports': '4 pockets, reinforced button placket',
      'Material / Finish': '100% combed cotton twill',
      'Dimensions / Size': 'Relaxed tailored fit (M / L)',
      'In the Box': 'Jacket in recyclable garment wrap',
      'Lusaka Delivery': 'Same-day (K35)',
    },
    variants: [
      { label: 'Olive · Medium' },
      { label: 'Olive · Large' },
      { label: 'Sand Beige · Medium' },
    ],
    imageUrl: ASSETS.catFashion,
  },
  {
    id: 'kafue-inverter-kit',
    brand: 'SunGrid',
    name: 'Mini Inverter Backup Kit 1000W',
    category: 'solar',
    categoryLabel: 'Power & Solar',
    price: 2850,
    originalPrice: 3200,
    badgeText: 'Free Lusaka Delivery',
    rating: 4.8,
    reviewCount: 76,
    inStock: true,
    warranty: '24-Month Solar Warranty',
    description:
      'Quiet pure-sine-wave home backup station that powers Wi-Fi routers, laptops, TVs, and room lighting seamlessly during outages. Charges from wall power or standard 12V solar panels.',
    highlights: [
      '1,000W pure sine wave safe for laptops and TVs',
      'Switchover under 15 ms keeps Wi-Fi online',
      'Multiple AC, USB-C PD, and DC output sockets',
    ],
    specs: {
      'Power / Capacity': '1,000W pure sine wave',
      'Connectivity / Ports': '2× AC sockets, USB-C PD, 12V DC',
      'Material / Finish': 'Powder-coated steel & ABS handle',
      'Dimensions / Size': '310 × 180 × 215 mm',
      'In the Box': 'Inverter station, AC cord, guide',
      'Lusaka Delivery': 'Free same-day',
    },
    variants: [
      { label: 'Station Only (1000W)' },
      { label: 'With 120W Solar Panel (+K950)', priceDelta: 950 },
    ],
    artworkId: 'inverter',
  },
];

export const TWENTY_FEATURES: FeatureItem[] = [
  {
    id: 1,
    title: 'MTN MoMo Integration',
    description: 'Approve checkout directly from your MTN phone prompt.',
    group: 'payments',
    iconName: 'Smartphone',
  },
  {
    id: 2,
    title: 'Airtel Money Support',
    description: 'Instant wallet checkout with zero bank card required.',
    group: 'payments',
    iconName: 'Wallet',
  },
  {
    id: 3,
    title: 'Secure SSL Checkout',
    description: 'Encrypted sessions protect every transaction end-to-end.',
    group: 'payments',
    iconName: 'Lock',
  },
  {
    id: 4,
    title: 'Lusaka Same-Day Delivery',
    description: 'Morning orders reach your office or home under 4 hours.',
    group: 'delivery',
    iconName: 'Zap',
  },
  {
    id: 5,
    title: 'Nationwide Shipping',
    description: 'Reliable routes to Copperbelt and all ten provinces.',
    group: 'delivery',
    iconName: 'Globe',
  },
  {
    id: 6,
    title: 'Real-Time Order Tracking',
    description: 'Check dispatch milestones anytime using your order ID.',
    group: 'delivery',
    iconName: 'MapPin',
  },
  {
    id: 7,
    title: '100% Genuine Products',
    description: 'Every electronics item is inspected and serial-verified.',
    group: 'guarantees',
    iconName: 'BadgeCheck',
  },
  {
    id: 8,
    title: 'Easy 7-Day Returns',
    description: 'Quick exchanges or refunds on unopened or faulty goods.',
    group: 'guarantees',
    iconName: 'RotateCcw',
  },
  {
    id: 9,
    title: 'WhatsApp Customer Care',
    description: 'Speak directly with our Lusaka desk on +260 767486515.',
    group: 'guarantees',
    iconName: 'MessageCircle',
  },
  {
    id: 10,
    title: 'Cash on Delivery (Lusaka)',
    description: 'Inspect your parcel first, then pay the courier in cash.',
    group: 'payments',
    iconName: 'Banknote',
  },
  {
    id: 11,
    title: 'Verified Local Sellers',
    description: 'Curated Zambian merchants vetted for stock and service.',
    group: 'guarantees',
    iconName: 'Store',
  },
  {
    id: 12,
    title: 'Bulk Order Discounts',
    description: 'Preferred Kwacha pricing for offices, schools, and teams.',
    group: 'rewards',
    iconName: 'Boxes',
  },
  {
    id: 13,
    title: 'Student Tech Discounts',
    description: 'Extra savings on laptop stands, chargers, and accessories.',
    group: 'rewards',
    iconName: 'GraduationCap',
  },
  {
    id: 14,
    title: 'Solar Product Warranty',
    description: 'Up to 24 months coverage on backup kits and lighting.',
    group: 'guarantees',
    iconName: 'Sun',
  },
  {
    id: 15,
    title: 'Price Match Guarantee',
    description: 'Transparent local pricing aligned with authorized dealers.',
    group: 'guarantees',
    iconName: 'BadgeDollarSign',
  },
  {
    id: 16,
    title: 'Eco-Friendly Packaging',
    description: 'Recyclable kraft boxes with minimal plastic filler.',
    group: 'delivery',
    iconName: 'Leaf',
  },
  {
    id: 17,
    title: 'Mobile-First Experience',
    description: 'Fast, lightweight browsing tuned for mobile networks.',
    group: 'delivery',
    iconName: 'TabletSmartphone',
  },
  {
    id: 18,
    title: 'Referral Reward Points',
    description: 'Invite friends and unlock K100 vouchers on next orders.',
    group: 'rewards',
    iconName: 'Gift',
  },
  {
    id: 19,
    title: 'Dedicated Business Accounts',
    description: 'VAT receipts and consolidated monthly invoicing.',
    group: 'rewards',
    iconName: 'Briefcase',
  },
  {
    id: 20,
    title: 'Always-On Storefront',
    description: 'Shop day or night with queued early-morning dispatch.',
    group: 'payments',
    iconName: 'Clock',
  },
];

export const CUSTOMER_REVIEWS = [
  {
    id: 'rev-1',
    initials: 'MM',
    name: 'Mwansa M.',
    location: 'Lusaka · Rhodes Park',
    quote:
      'Ordered a power bank in the morning and it was delivered to my office in Rhodes Park by 2 PM. Paying with MoMo was instant and smooth — my go-to shop now.',
    purchase: 'Calus 30,000mAh Power Bank',
    avatarClass: 'bg-primary-fixed text-on-primary-fixed',
  },
  {
    id: 'rev-2',
    initials: 'CK',
    name: 'Chileshe K.',
    location: 'Kitwe · Copperbelt',
    quote:
      'I was worried about shipping to Kitwe, but my solar lighting kit arrived in perfect condition after 2 days. Customer care on WhatsApp replied right away.',
    purchase: 'Condere Solar Lighting System',
    avatarClass: 'bg-secondary-fixed text-on-secondary-fixed',
  },
];

export const HELP_FAQS = [
  {
    q: 'How fast is delivery in Lusaka?',
    a: 'Orders placed before 2:00 PM inside Lusaka qualify for same-day delivery in under 4 hours for K35 — or free on orders over K1,000.',
  },
  {
    q: 'How do I pay with MTN MoMo or Airtel Money?',
    a: 'Choose MTN MoMo or Airtel Money at checkout, enter your +260 phone number, and confirm the payment prompt on your mobile phone. No bank card is needed.',
  },
  {
    q: 'Can I pay Cash on Delivery?',
    a: 'Yes, Cash on Delivery is available for all Lusaka addresses. Simply select Cash on Delivery at checkout and pay our courier when your parcel arrives.',
  },
  {
    q: 'What is your return and warranty policy?',
    a: 'All items include a 7-day easy return or size-exchange window. Electronics carry 6 to 24 months local warranty serviced directly through our Lusaka hub.',
  },
];

export const SAMPLE_ORDERS: OrderRecord[] = [
  {
    id: 'ZED-1042',
    createdAt: 'Today, 09:15 AM',
    statusStep: 2,
    statusLabel: 'Out for Delivery',
    items: [
      {
        name: '30,000mAh Power Bank',
        variantLabel: 'Matte Black',
        quantity: 1,
        unitPrice: 450,
      },
      {
        name: 'Portable Laptop Stand',
        variantLabel: 'Brushed Silver',
        quantity: 1,
        unitPrice: 350,
      },
    ],
    subtotal: 800,
    discount: 0,
    shippingFee: 35,
    total: 835,
    zoneLabel: 'Lusaka Deliveries',
    paymentMethod: 'mtn_momo',
    customerName: 'Mwansa M.',
    phone: '+260 96 412 8890',
    address: 'Plot 14, Great East Road, Rhodes Park, Lusaka',
  },
];

export function formatZmw(amount: number): string {
  return `K${amount.toLocaleString('en-ZM')}`;
}
