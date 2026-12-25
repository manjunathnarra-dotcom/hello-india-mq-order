import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShoppingBag,
  Search,
  Plus,
  Minus,
  Trash2,
  X,
  Clock,
  MapPin,
  CheckCircle2,
  Receipt,
  Sparkles,
  Utensils,
  RotateCcw,
  Settings,
  Store,
  Pencil,
  Download,
  Upload,
  Printer,
  ClipboardList,
  EyeOff,
  Eye,
  Volume2,
  VolumeX,
  LogOut,
  Lock,
  Database,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { playOrderChime } from './sound';

// ============================================================================
// CONSTANTS & FALLBACK DATA
// ============================================================================
const CART_STORAGE_KEY = 'hello-india-mq-cart-v2';
const ORDERS_STORAGE_KEY = 'hello-india-mq-orders-v2';
const MENU_STORAGE_KEY = 'hello-india-mq-menu-v4';
const CONFIG_STORAGE_KEY = 'hello-india-mq-config-v4';

const IMAGES = {
  logo: '/images/logo.png',
  hero: '/images/hero.jpg',
  curry: '/images/curry.jpg',
  biryani: '/images/biryani.jpg',
  snacks: '/images/snacks.jpg',
};

const IMAGE_PRESETS = [
  { id: 'none', label: 'No Photo' },
  { id: 'curry', label: 'Curry & Naan Photo' },
  { id: 'biryani', label: 'Biryani Photo' },
  { id: 'snacks', label: 'Samosa & Snacks Photo' },
  { id: 'hero', label: 'Takeaway Feast Photo' },
];

const DEFAULT_SHOP_CONFIG = {
  shopName: 'Hello India MQ',
  shortLocation: 'Takeaway Pickup • Macquarie Centre',
  fullAddress: 'Shop 2095A, Level 2 Food Court, Macquarie Park',
  prepTime: '15–20 mins',
  bannerTagline: 'Freshly Cooked to Order • Skip the Queue',
  gstPercent: 10,
  ticketPrefix: 'MQ',
};

// Veg & Non-Veg Curries of Choice (with short customer-friendly descriptions)
const VEG_CURRIES = [
  {
    id: 'chole',
    name: 'Chole',
    type: 'veg',
    description: 'Hearty white chickpeas simmered in a tangy tomato, onion, and roasted spice gravy.',
  },
  {
    id: 'sambar',
    name: 'Sambar',
    type: 'veg',
    description: 'Traditional South Indian lentil and vegetable stew tempered with mustard seeds and curry leaves.',
  },
  {
    id: 'paneer',
    name: 'Paneer',
    type: 'veg',
    description: 'Soft Indian cottage cheese cubes cooked in a rich, creamy spiced tomato gravy.',
  },
  {
    id: 'daal',
    name: 'Daal',
    type: 'veg',
    description: 'Comforting slow-simmered yellow lentils finished with garlic, cumin, and ghee tempering.',
  },
];

const NON_VEG_CURRIES = [
  {
    id: 'butter-chicken',
    name: 'Butter Chicken',
    type: 'nonveg',
    description: 'Chargrilled chicken pieces simmered in a velvety, mild tomato, butter, and fenugreek sauce.',
  },
  {
    id: 'spicy-chicken-curry',
    name: 'Spicy Chicken Curry',
    type: 'nonveg',
    description: 'Homestyle chicken curry slow-cooked with bold roasted Indian spices and chillies.',
  },
  {
    id: 'goat-masala',
    name: 'Goat Masala',
    type: 'nonveg',
    description: 'Traditional bone-in goat slow-braised in a rich, aromatic onion and tomato masala.',
  },
  {
    id: 'lamb-rogan-josh',
    name: 'Lamb Rogan Josh',
    type: 'nonveg',
    description: 'Tender diced lamb slow-cooked with Kashmiri chilli, cardamom, cloves, and caramelised onion.',
  },
  {
    id: 'lamb-korma',
    name: 'Lamb Korma',
    type: 'nonveg',
    description: 'Mild, creamy lamb curry cooked in a silky yoghurt, cashew, and warm spice sauce.',
  },
  {
    id: 'lamb-vindaloo',
    name: 'Lamb Vindaloo',
    type: 'nonveg',
    description: 'Fiery Goan-style tangy lamb curry simmered with vinegar, garlic, and red chillies.',
  },
];

const ALL_CURRIES = [...VEG_CURRIES, ...NON_VEG_CURRIES];

function getCurryOptionsForPool(pool) {
  if (pool === 'veg') return VEG_CURRIES;
  if (pool === 'nonveg') return NON_VEG_CURRIES;
  if (pool === 'chicken_paneer') {
    return ALL_CURRIES.filter((c) =>
      ['butter-chicken', 'spicy-chicken-curry', 'paneer'].includes(c.id)
    );
  }
  if (pool === 'lamb') {
    return NON_VEG_CURRIES.filter((c) =>
      ['lamb-rogan-josh', 'lamb-korma', 'lamb-vindaloo'].includes(c.id)
    );
  }
  if (pool === 'goat') {
    return NON_VEG_CURRIES.filter((c) => c.id === 'goat-masala');
  }
  return ALL_CURRIES;
}

const ADD_ONS = [
  { id: 'can-drink-upgrade', name: 'Upgrade to Can of Drink', price: 1.5 },
  { id: 'plain-naan', name: 'Plain Naan', price: 4.0 },
  { id: 'garlic-naan', name: 'Garlic Naan', price: 4.5 },
  { id: 'roti', name: 'Tandoori Roti', price: 4.5 },
];

const PICKUP_SLOTS = [
  { id: 'asap', label: 'ASAP (15–20 mins)' },
  { id: '30m', label: 'In 30 mins' },
  { id: '45m', label: 'In 45 mins' },
  { id: '60m', label: 'In 1 hour' },
];

// Category display order matching the Hello India MQ menu
const CATEGORY_ORDER = [
  'Special Meal Deals',
  'Special Thali',
  'Combination Meals',
  'Box Curries',
  'Biryani',
  'South Indian Specials',
  'Tandoori & Frankie',
  'Street Food',
  'Tandoori Breads',
];


const FEATURED_CONFIG = [
  { id: 'chicken-65-biryani', badge: 'No. 1 most liked' },
  { id: 'combo-2-curry', badge: 'No. 2 most liked' },
  { id: 'tandoori-chicken-biryani', badge: 'No. 3 most liked' },
  { id: 'special-2-curries-deal', badge: 'Popular' },
  { id: 'garlic-naan', badge: 'Popular' },
  { id: 'masala-dosa', badge: 'Popular' },
  { id: 'samosa-1pc', badge: 'Popular' },
  { id: 'tandoori-chicken-combo', badge: 'Popular' },
];

function slugifyCategory(cat) {
  return 'cat-' + cat.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

const DEFAULT_MENU_ITEMS = [
  // --- Special Meal Deals ---
  {
    id: 'special-2-curries-deal',
    name: '2 Curries with Rice, Naan & Water',
    category: 'Special Meal Deals',
    price: 19.9,
    description:
      'Choose any 2 veg or non-veg curries served with steamed rice, Plain or Garlic Naan, and a 500ml water bottle (upgrade to a can of drink for +$1.50).',
    imageKey: 'hero',
    tags: ['Special Deal'],
    vegetarian: false,
    glutenFree: false,
    customizable: true,
    curryRule: { pool: 'all', count: 2 },
    available: true,
  },
  {
    id: 'todays-special-rice-curry',
    name: "Today's Special: Rice with Curry (Box Only)",
    category: 'Special Meal Deals',
    price: 10.0,
    description:
      'Quick value takeaway box featuring steamed basmati rice paired with your choice of 1 freshly cooked curry.',
    imageKey: 'curry',
    tags: ["Today's Special"],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'all', count: 1 },
    available: true,
  },
  {
    id: 'veg-special-rice-curry',
    name: 'Veg Special: Rice with Veg Curry (Box Only)',
    category: 'Special Meal Deals',
    price: 8.0,
    description:
      'Budget-friendly vegetarian takeaway box with steamed basmati rice and your choice of 1 veg curry.',
    imageKey: 'curry',
    tags: ['Veg Deal'],
    vegetarian: true,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'veg', count: 1 },
    available: true,
  },

  // --- Special Thali ---
  {
    id: 'veg-thali',
    name: 'Vegetarian Thali',
    category: 'Special Thali',
    price: 22.5,
    description:
      'Complete vegetarian platter with your choice of any 2 veg curries, basmati rice, naan bread, fresh salad with mint chutney, crispy papad, and dessert.',
    imageKey: 'hero',
    tags: ['Special Thali'],
    vegetarian: true,
    glutenFree: false,
    customizable: true,
    curryRule: { pool: 'veg', count: 2 },
    available: true,
  },
  {
    id: 'non-veg-thali',
    name: 'Non-Vegetarian Thali',
    category: 'Special Thali',
    price: 24.5,
    description:
      'Complete feast platter with your choice of any 2 curries (veg or non-veg), basmati rice, naan bread, fresh salad with mint chutney, crispy papad, and dessert.',
    imageKey: 'hero',
    tags: ['Special Thali'],
    vegetarian: false,
    glutenFree: false,
    customizable: true,
    curryRule: { pool: 'all', count: 2 },
    available: true,
  },

  // --- Combination Meals ---
  {
    id: 'combo-1-veg',
    name: '1 Veg Curry & Rice',
    category: 'Combination Meals',
    price: 13.5,
    description:
      'Choose 1 vegetarian curry (Chole, Sambar, Paneer, or Daal) served over steamed basmati rice.',
    imageKey: 'curry',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'veg', count: 1 },
    available: true,
  },
  {
    id: 'combo-1-nonveg',
    name: '1 Non-Veg Curry & Rice',
    category: 'Combination Meals',
    price: 14.5,
    description:
      'Choose 1 non-vegetarian curry (Butter Chicken, Spicy Chicken, Goat Masala, or Lamb) served over steamed basmati rice.',
    imageKey: 'curry',
    tags: [],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'nonveg', count: 1 },
    available: true,
  },
  {
    id: 'combo-2-veg',
    name: '2 Veg Curry & Rice',
    category: 'Combination Meals',
    price: 15.5,
    description:
      'Choose any 2 vegetarian curries (Chole, Sambar, Paneer, or Daal) served with steamed basmati rice.',
    imageKey: 'curry',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'veg', count: 2 },
    available: true,
  },
  {
    id: 'combo-2-curry',
    name: '2 Curry & Rice',
    category: 'Combination Meals',
    price: 16.5,
    description:
      'Mix and match any 2 curries from all our veg and non-veg curries, served with steamed basmati rice.',
    imageKey: 'curry',
    tags: ['Popular'],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'all', count: 2 },
    available: true,
  },

  // --- Box Curries ---
  {
    id: 'box-curry-veggies',
    name: 'Box Curry — Veggies',
    category: 'Box Curries',
    price: 18.9,
    description:
      'Generous full takeaway container of your chosen vegetarian curry (Chole, Sambar, Paneer, or Daal), ideal for sharing.',
    imageKey: 'curry',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'veg', count: 1 },
    available: true,
  },
  {
    id: 'box-curry-chicken-paneer',
    name: 'Box Curry — Chicken / Paneer',
    category: 'Box Curries',
    price: 19.9,
    description:
      'Generous full takeaway container of Butter Chicken, Spicy Chicken Curry, or Paneer curry.',
    imageKey: 'curry',
    tags: ['Popular'],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'chicken_paneer', count: 1 },
    available: true,
  },
  {
    id: 'box-curry-lamb',
    name: 'Box Curry — Lamb',
    category: 'Box Curries',
    price: 20.9,
    description:
      'Generous full takeaway container of slow-cooked Lamb Rogan Josh, Lamb Korma, or Lamb Vindaloo.',
    imageKey: 'curry',
    tags: [],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'lamb', count: 1 },
    available: true,
  },
  {
    id: 'box-curry-goat',
    name: 'Box Curry — Goat',
    category: 'Box Curries',
    price: 20.9,
    description:
      'Generous full takeaway container of traditional bone-in Goat Masala slow-braised in aromatic spices.',
    imageKey: 'curry',
    tags: [],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    curryRule: { pool: 'goat', count: 1 },
    available: true,
  },

  // --- Biryani ---
  {
    id: 'veg-biryani',
    name: 'Veg Biryani',
    category: 'Biryani',
    price: 17.0,
    description:
      'A fragrant vegetarian rice dish made by slow-cooking basmati rice with mixed vegetables, saffron, and whole aromatic spices.',
    imageKey: 'biryani',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: true,
    available: true,
  },
  {
    id: 'chicken-biryani',
    name: 'Chicken Biryani',
    category: 'Biryani',
    price: 20.0,
    description:
      'A classic non-vegetarian delicacy where marinated chicken pieces are layered with basmati rice and slow-cooked with aromatic spices and herbs.',
    imageKey: 'biryani',
    tags: ['Best Seller'],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    available: true,
  },
  {
    id: 'chicken-65-biryani',
    name: 'Chicken 65 Biryani',
    category: 'Biryani',
    price: 22.0,
    description:
      'A spicy non-vegetarian fusion dish layering aromatic biryani rice with deep-fried, fiery, red-spiced Chicken 65 bites.',
    imageKey: 'biryani',
    tags: ['Chef Special'],
    vegetarian: false,
    glutenFree: false,
    customizable: true,
    available: true,
  },
  {
    id: 'tandoori-chicken-biryani',
    name: 'Tandoori Chicken Biryani',
    category: 'Biryani',
    price: 20.0,
    description:
      'A non-vegetarian specialty that combines the smoky flavors of tandoor-roasted chicken with deeply spiced, slow-cooked basmati rice.',
    imageKey: 'biryani',
    tags: [],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    available: true,
  },
  {
    id: 'lamb-biryani',
    name: 'Lamb Biryani',
    category: 'Biryani',
    price: 21.0,
    description:
      'A rich, flavorful non-vegetarian dish made by slow-cooking tender pieces of lamb with spiced basmati rice, caramelized onions, and saffron.',
    imageKey: 'biryani',
    tags: [],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    available: true,
  },
  {
    id: 'goat-biryani',
    name: 'Goat Biryani',
    category: 'Biryani',
    price: 21.0,
    description:
      'A traditional, robust non-vegetarian rice dish featuring bone-in goat meat slow-cooked with basmati rice, yogurt, and a blend of intense spices.',
    imageKey: 'biryani',
    tags: [],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    available: true,
  },
  {
    id: 'half-family-biryani',
    name: 'Half Family Pack Biryani (4 ppl)',
    category: 'Biryani',
    price: 65.0,
    description:
      'Family-size slow-cooked biryani pack serving 4 people. Mention your preferred biryani variety in special instructions.',
    imageKey: 'biryani',
    tags: ['Family Pack'],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    available: true,
  },
  {
    id: 'full-family-biryani',
    name: 'Full Family Pack Biryani (8 ppl)',
    category: 'Biryani',
    price: 120.0,
    description:
      'Large party-size slow-cooked biryani pack serving 8 people. Mention your preferred biryani variety in special instructions.',
    imageKey: 'biryani',
    tags: ['Party Pack'],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    available: true,
  },

  // --- South Indian Specials ---
  {
    id: 'idly-3pcs',
    name: 'Idly (3 pcs)',
    category: 'South Indian Specials',
    price: 10.0,
    description:
      'Traditional savory South Indian steamed rice and lentil cakes—soft, fluffy, and completely vegetarian.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: false,
    available: true,
  },
  {
    id: 'plain-dosa',
    name: 'Plain Dosa',
    category: 'South Indian Specials',
    price: 10.0,
    description:
      'A thin, golden crispy crepe made from a fermented batter of soaked rice and urad dal cooked on a hot griddle.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: false,
    available: true,
  },
  {
    id: 'masala-dosa',
    name: 'Masala Dosa',
    category: 'South Indian Specials',
    price: 13.5,
    description:
      'Crispy plain dosa filled with a mildly spiced, savory mashed potato and onion filling.',
    imageKey: 'none',
    tags: ['Popular'],
    vegetarian: true,
    glutenFree: true,
    customizable: false,
    available: true,
  },
  {
    id: 'paneer-masala-dosa',
    name: 'Paneer Masala Dosa',
    category: 'South Indian Specials',
    price: 15.0,
    description:
      'A hearty vegetarian crepe filled with the classic spiced potato mix plus crumbled or diced paneer (Indian cottage cheese).',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: false,
    available: true,
  },
  {
    id: 'cheese-masala-dosa',
    name: 'Cheese Masala Dosa',
    category: 'South Indian Specials',
    price: 15.0,
    description:
      'A fusion vegetarian favorite where melted cheese is added to the traditional crispy dosa and spiced potato filling.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: false,
    available: true,
  },
  {
    id: 'lemon-rice',
    name: 'Lemon Rice',
    category: 'South Indian Specials',
    price: 10.0,
    description:
      'A tangy vegetarian dish made by mixing rice with a tempering of mustard seeds, curry leaves, peanuts, turmeric, and fresh lemon juice.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: false,
    available: true,
  },
  {
    id: 'tamarind-rice',
    name: 'Tamarind Rice',
    category: 'South Indian Specials',
    price: 10.0,
    description:
      'A tangy and spicy vegetarian rice dish mixed with a thick paste made from tamarind extract, roasted lentils, peanuts, and dried red chilies.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: false,
    available: true,
  },
  {
    id: 'bagara-rice',
    name: 'Bagara Rice',
    category: 'South Indian Specials',
    price: 7.0,
    description:
      'A traditional Hyderabadi vegetarian rice dish cooked with whole spices like cinnamon, cardamom, and cloves, tempered with onions and mint.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: true,
    customizable: false,
    available: true,
  },
  {
    id: 'gulab-jamun-1pc',
    name: 'Gulab Jamun (1 pc)',
    category: 'South Indian Specials',
    price: 4.0,
    description:
      'Deep-fried milk-solid (khoya) dough ball soaked in warm sweet syrup flavored with rose water and cardamom.',
    imageKey: 'none',
    tags: ['Dessert'],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'double-ka-meetha',
    name: 'Double-ka-meetha',
    category: 'South Indian Specials',
    price: 4.0,
    description:
      'A rich Hyderabadi vegetarian dessert made by deep-frying bread slices and soaking them in thickened, sweetened saffron and cardamom milk.',
    imageKey: 'none',
    tags: ['Dessert'],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },

  // --- Tandoori & Frankie ---
  {
    id: 'tandoori-chicken-piece',
    name: 'Tandoori Chicken Piece (1 pc)',
    category: 'Tandoori & Frankie',
    price: 7.5,
    description:
      'Bone-in chicken piece marinated in yogurt and traditional Indian spices, then roasted in a high-temperature clay tandoor oven.',
    imageKey: 'none',
    tags: [],
    vegetarian: false,
    glutenFree: true,
    customizable: true,
    available: true,
  },
  {
    id: 'tandoori-chicken-combo',
    name: 'Tandoori Chicken Combo',
    category: 'Tandoori & Frankie',
    price: 14.0,
    description:
      'One piece Tandoori Chicken, Plain or Garlic Naan bread, and a water bottle. Upgrade to any can of drink for +$1.50.',
    imageKey: 'hero',
    tags: ['Combo'],
    vegetarian: false,
    glutenFree: false,
    customizable: true,
    available: true,
  },
  {
    id: 'chicken-frankie',
    name: 'Chicken Frankie',
    category: 'Tandoori & Frankie',
    price: 15.0,
    description:
      'A popular non-vegetarian Indian street wrap made by rolling spicy, pan-roasted chicken chunks and fresh salad inside a flatbread with mint and tangy sauces.',
    imageKey: 'none',
    tags: [],
    vegetarian: false,
    glutenFree: false,
    customizable: true,
    available: true,
  },
  {
    id: 'paneer-frankie',
    name: 'Paneer Frankie',
    category: 'Tandoori & Frankie',
    price: 15.0,
    description:
      'A vegetarian wrap where marinated and grilled paneer (cottage cheese) cubes are rolled in a flatbread along with tangy sauces and crunchy salads.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: true,
    available: true,
  },
  {
    id: 'masala-potato-frankie',
    name: 'Masala Potato Frankie',
    category: 'Tandoori & Frankie',
    price: 14.0,
    description:
      'A comforting vegetarian roll featuring a spiced, mashed potato filling wrapped in a flatbread with tangy chutneys and fresh salad.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: true,
    available: true,
  },

  // --- Street Food ---
  {
    id: 'samosa-1pc',
    name: 'Samosa (1 pc)',
    category: 'Street Food',
    price: 5.0,
    description:
      'A popular vegetarian snack featuring a crispy, deep-fried pastry shell stuffed with a spiced mixture of mashed potatoes and green peas.',
    imageKey: 'snacks',
    tags: ['Popular'],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'chilli-bhajji-pakoda-vada',
    name: 'Chilli Bhajji / Bread Pakoda / Vada (1 pc)',
    category: 'Street Food',
    price: 4.0,
    description:
      'Crispy deep-fried vegetarian fritters—choose Chilli Bhajji, Bread Pakoda, or Vada in special instructions.',
    imageKey: 'snacks',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: true,
    available: true,
  },
  {
    id: 'chole-bhatura',
    name: 'Chole Bhatura',
    category: 'Street Food',
    price: 17.0,
    description:
      'A hearty vegetarian meal combining spicy, tangy white chickpea curry (chole) served alongside large, deep-fried puffy bread (bhatura).',
    imageKey: 'none',
    tags: ['Popular'],
    vegetarian: true,
    glutenFree: false,
    customizable: true,
    available: true,
  },
  {
    id: 'samosa-chana-chaat',
    name: 'Samosa Chana Chaat',
    category: 'Street Food',
    price: 13.0,
    description:
      'A tangy, spicy vegetarian street food made by crushing samosas and topping them with chickpea curry, yogurt, tamarind chutney, and fresh coriander.',
    imageKey: 'snacks',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'papdi-chaat',
    name: 'Papdi Chaat',
    category: 'Street Food',
    price: 13.0,
    description:
      'A crunchy, sweet, and tangy vegetarian snack made with crisp fried dough wafers (papdis) topped with boiled potatoes, chickpeas, yogurt, and assorted chutneys.',
    imageKey: 'snacks',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },

  // --- Tandoori Breads ---
  {
    id: 'roti',
    name: 'Roti',
    category: 'Tandoori Breads',
    price: 4.5,
    description:
      'A simple, wholesome vegetarian flatbread made from whole wheat flour and baked against the walls of a hot clay tandoor.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'plain-naan',
    name: 'Plain Naan',
    category: 'Tandoori Breads',
    price: 4.0,
    description:
      'A soft, slightly chewy vegetarian flatbread made from refined flour dough, traditionally baked in a tandoor oven.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'garlic-naan',
    name: 'Garlic Naan',
    category: 'Tandoori Breads',
    price: 4.5,
    description:
      'A fragrant vegetarian variation of traditional naan, topped with minced garlic and fresh coriander before being baked in the tandoor.',
    imageKey: 'none',
    tags: ['Popular'],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'cheese-naan',
    name: 'Cheese Naan',
    category: 'Tandoori Breads',
    price: 6.5,
    description:
      'A rich vegetarian flatbread where refined flour dough is stuffed with shredded cheese before baking, resulting in a gooey center.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'chilli-cheese-naan',
    name: 'Chilli Cheese Naan',
    category: 'Tandoori Breads',
    price: 6.7,
    description:
      'A spicy and gooey vegetarian flatbread stuffed with a mix of melting cheese and finely chopped green chilies, baked in a tandoor.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'cheese-garlic-naan',
    name: 'Cheese & Garlic Naan',
    category: 'Tandoori Breads',
    price: 7.0,
    description:
      'Savory vegetarian flatbread stuffed with melted cheese and generously topped with minced garlic before being baked in the clay oven.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'aloo-kulcha',
    name: 'Aloo Kulcha',
    category: 'Tandoori Breads',
    price: 7.5,
    description:
      'A hearty vegetarian flatbread stuffed with a seasoned mixture of mashed potatoes, coriander, and spices, cooked in a tandoor.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'peshwari-naan',
    name: 'Peshwari Naan',
    category: 'Tandoori Breads',
    price: 8.0,
    description:
      'A sweet vegetarian flatbread stuffed with a rich mixture of desiccated coconut, sultanas, and chopped nuts, baked until golden in the tandoor.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
  {
    id: 'paneer-kulcha',
    name: 'Paneer Kulcha',
    category: 'Tandoori Breads',
    price: 8.0,
    description:
      'A savory vegetarian flatbread stuffed with crumbled, spiced paneer (Indian cottage cheese) and fresh herbs, baked in a traditional clay oven.',
    imageKey: 'none',
    tags: [],
    vegetarian: true,
    glutenFree: false,
    customizable: false,
    available: true,
  },
];

const ORDER_STATUS_FLOW = ['New', 'Preparing', 'Ready', 'Collected'];

function formatAUD(amount) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

function getItemImage(item) {
  if (!item || !item.imageKey || item.imageKey === 'none') return null;
  return IMAGES[item.imageKey] || null;
}

function safeLoadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback)) {
      return Array.isArray(parsed) ? parsed : fallback;
    }
    return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed } : fallback;
  } catch {
    return fallback;
  }
}

// Convert DB snake_case rows <-> JS camelCase objects
function mapDbMenuItem(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    description: row.description || '',
    imageKey: row.image_key || 'none',
    tags: Array.isArray(row.tags) ? row.tags : [],
    vegetarian: Boolean(row.vegetarian),
    glutenFree: Boolean(row.gluten_free),
    customizable: Boolean(row.customizable),
    curryRule: row.curry_rule || undefined,
    available: row.available !== false,
  };
}

function toDbMenuItem(item) {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    price: Number(item.price),
    description: item.description,
    image_key: item.imageKey || 'none',
    tags: item.tags || [],
    vegetarian: Boolean(item.vegetarian),
    gluten_free: Boolean(item.glutenFree),
    customizable: Boolean(item.customizable),
    curry_rule: item.curryRule || null,
    available: item.available !== false,
  };
}

function mapDbOrder(row) {
  const placedDate = row.created_at ? new Date(row.created_at) : new Date();
  return {
    id: row.id,
    ticketNumber: row.ticket_number,
    status: row.status || 'New',
    placedAt: placedDate.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
    customerName: row.customer_name,
    customerPhone: row.customer_phone || '',
    pickupLabel: row.pickup_label,
    includeCutlery: Boolean(row.include_cutlery),
    promoCode: row.promo_code || '',
    subtotal: Number(row.subtotal),
    discount: Number(row.discount || 0),
    total: Number(row.total),
    items: Array.isArray(row.items) ? row.items : [],
  };
}

function copyTextFallback(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  return Promise.resolve();
}

function formatCurriesSummary(curries) {
  if (!curries || curries.length === 0) return '';
  const counts = {};
  curries.forEach((name) => {
    counts[name] = (counts[name] || 0) + 1;
  });
  return Object.entries(counts)
    .map(([name, qty]) => (qty > 1 ? `${qty}x ${name}` : name))
    .join(', ');
}

// ============================================================================
// STAFF LOGIN GATE (Used when Supabase is configured)
// ============================================================================
function StaffLoginForm({ onLoginSuccess, showToast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setErrorMsg('');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (error) {
      setErrorMsg(error.message || 'Invalid staff credentials.');
      return;
    }
    showToast('Signed in to Store Manager');
    onLoginSuccess(data.session);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <img
            src={IMAGES.logo}
            alt="Store logo"
            className="h-12 w-12 rounded-xl border border-stone-200 bg-white object-contain p-0.5 shadow-sm"
          />
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Staff Sign In
            </h2>
            <p className="text-xs text-slate-500">
              Sign in with your Supabase staff account to manage menu & live orders.
            </p>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Staff Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="store@helloindiamq.com.au"
            className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
          />
        </div>

        {errorMsg && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-amber-600 disabled:opacity-50"
        >
          {loading ? 'Signing in...' : 'Open Store Manager'}
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// ITEM CUSTOMISATION MODAL (Required Curry Selection + Add-ons + Notes)
// ============================================================================
function CustomizeModal({ item, onClose, onConfirm }) {
  const [selectedCurries, setSelectedCurries] = useState([]);
  const [selectedAddOns, setSelectedAddOns] = useState([]);
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedCurries([]);
    setSelectedAddOns([]);
    setNotes('');
    setQuantity(1);
  }, [item]);

  if (!item) return null;

  const photo = getItemImage(item);
  const curryRule = item.curryRule || null;
  const curryOptions = curryRule ? getCurryOptionsForPool(curryRule.pool) : [];
  const requiredCount = curryRule ? curryRule.count : 0;
  const isCurryComplete = !curryRule || selectedCurries.length === requiredCount;

  function handleSelectSingleCurry(curryName) {
    setSelectedCurries([curryName]);
  }

  function handleChangeMultiCurry(curryName, delta) {
    setSelectedCurries((prev) => {
      if (delta > 0) {
        if (prev.length >= requiredCount) return prev;
        return [...prev, curryName];
      }
      const idx = prev.indexOf(curryName);
      if (idx === -1) return prev;
      const next = [...prev];
      next.splice(idx, 1);
      return next;
    });
  }

  function toggleAddOn(addOnId) {
    setSelectedAddOns((prev) =>
      prev.includes(addOnId)
        ? prev.filter((id) => id !== addOnId)
        : [...prev, addOnId]
    );
  }

  const chosenAddOnObjects = ADD_ONS.filter((a) => selectedAddOns.includes(a.id));
  const addOnsUnitTotal = chosenAddOnObjects.reduce((sum, a) => sum + a.price, 0);
  const unitPrice = item.price + addOnsUnitTotal;
  const lineTotal = unitPrice * quantity;

  const poolLabel =
    curryRule?.pool === 'veg'
      ? 'Veg'
      : curryRule?.pool === 'nonveg'
      ? 'Non-Veg'
      : curryRule?.pool === 'chicken_paneer'
      ? 'Chicken / Paneer'
      : curryRule?.pool === 'lamb'
      ? 'Lamb'
      : curryRule?.pool === 'goat'
      ? 'Goat'
      : 'Veg or Non-Veg';

  function handleAdd() {
    if (!isCurryComplete) return;
    const sortedCurries = selectedCurries.slice().sort();
    onConfirm({
      lineId: `${item.id}-${sortedCurries.join('|')}-${selectedAddOns
        .slice()
        .sort()
        .join(',')}-${notes.trim()}`,
      itemId: item.id,
      name: item.name,
      basePrice: item.price,
      unitPrice,
      quantity,
      curries: selectedCurries,
      addOns: chosenAddOnObjects,
      notes: notes.trim(),
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Customise ${item.name}`}
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="relative">
          {photo ? (
            <div className="relative h-40 w-full overflow-hidden bg-slate-900">
              <img
                src={photo}
                alt={item.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-5 right-14 text-white">
                <h2 className="text-xl font-bold leading-tight">{item.name}</h2>
                <p className="mt-0.5 text-sm font-medium text-amber-300">
                  {formatAUD(item.price)}
                </p>
              </div>
            </div>
          ) : (
            <div className="border-b border-slate-100 bg-amber-50/60 px-5 py-4 pr-14">
              <h2 className="text-xl font-bold text-slate-900">{item.name}</h2>
              <p className="mt-0.5 text-sm font-semibold text-amber-700">
                {formatAUD(item.price)}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute right-3.5 top-3.5 rounded-full bg-white/90 p-2 text-slate-700 shadow-sm transition hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Item Description */}
          <p className="text-sm leading-relaxed text-slate-600">{item.description}</p>

          {/* Required Curry Selection */}
          {curryRule && (
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Utensils className="h-4 w-4 text-amber-600" />
                  Choose {requiredCount} {poolLabel}{' '}
                  {requiredCount === 1 ? 'Curry' : 'Curries'}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isCurryComplete
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  Required • {selectedCurries.length}/{requiredCount}
                </span>
              </div>

              <div className="space-y-2">
                {curryOptions.map((curry) => {
                  const chosenQty = selectedCurries.filter(
                    (c) => c === curry.name
                  ).length;

                  if (requiredCount === 1) {
                    const active = chosenQty > 0;
                    return (
                      <button
                        key={curry.id}
                        type="button"
                        onClick={() => handleSelectSingleCurry(curry.name)}
                        className={`flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                          active
                            ? 'border-amber-600 bg-amber-50/70 ring-1 ring-amber-600'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              {curry.name}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                curry.type === 'veg'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {curry.type === 'veg' ? 'Veg' : 'Non-Veg'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {curry.description}
                          </p>
                        </div>
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? 'border-amber-600 bg-amber-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    );
                  }

                  // Multi-curry selector (requiredCount >= 2; supports 2 different or 2 of same)
                  const canAddMore = selectedCurries.length < requiredCount;
                  return (
                    <div
                      key={curry.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                        chosenQty > 0
                          ? 'border-amber-600 bg-amber-50/70'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {curry.name}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              curry.type === 'veg'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {curry.type === 'veg' ? 'Veg' : 'Non-Veg'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {curry.description}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {chosenQty > 0 && (
                          <button
                            type="button"
                            onClick={() => handleChangeMultiCurry(curry.name, -1)}
                            aria-label={`Remove ${curry.name}`}
                            className="rounded-lg border border-stone-200 bg-white p-1.5 text-slate-700 hover:bg-stone-100"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {chosenQty > 0 && (
                          <span className="w-5 text-center text-xs font-extrabold text-amber-800">
                            {chosenQty}
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={!canAddMore}
                          onClick={() => handleChangeMultiCurry(curry.name, 1)}
                          aria-label={`Select ${curry.name}`}
                          className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
                        >
                          {chosenQty > 0 ? '+' : 'Select'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Add-ons */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                Add Breads & Drink Upgrade
              </span>
              <span className="text-xs text-slate-400">Optional</span>
            </div>
            <div className="space-y-2">
              {ADD_ONS.map((addOn) => {
                const checked = selectedAddOns.includes(addOn.id);
                return (
                  <button
                    key={addOn.id}
                    type="button"
                    onClick={() => toggleAddOn(addOn.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                      checked
                        ? 'border-amber-600 bg-amber-50/70 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded border ${
                          checked
                            ? 'border-amber-600 bg-amber-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <CheckCircle2 className="h-3 w-3" />}
                      </span>
                      <span className="font-medium">{addOn.name}</span>
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      +{formatAUD(addOn.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Special Instructions */}
          <div>
            <label
              htmlFor="kitchen-notes"
              className="mb-1.5 block text-sm font-semibold text-slate-900"
            >
              Special Instructions
            </label>
            <input
              id="kitchen-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Plain or Garlic Naan, nut allergy, no coriander..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/80 p-4">
          {!isCurryComplete && (
            <p className="mb-2 text-center text-xs font-semibold text-amber-700">
              Please select {requiredCount - selectedCurries.length} more{' '}
              {poolLabel.toLowerCase()}{' '}
              {requiredCount - selectedCurries.length === 1 ? 'curry' : 'curries'}{' '}
              to add this item.
            </p>
          )}
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold text-slate-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
                className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!isCurryComplete}
              onClick={handleAdd}
              className="flex flex-1 items-center justify-between rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              <span>Add to Order</span>
              <span>{formatAUD(lineTotal)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ORDER CONFIRMATION MODAL
// ============================================================================
function OrderConfirmationModal({ order, shopName, gstPercent, onClose }) {
  if (!order) return null;
  const gstFraction = gstPercent > 0 ? gstPercent / (100 + gstPercent) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Order confirmed"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="bg-emerald-600 px-6 py-6 text-center text-white">
          <img
            src={IMAGES.logo}
            alt={`${shopName} logo`}
            className="mx-auto mb-3 h-14 w-14 rounded-2xl bg-white object-contain p-1 shadow-md"
          />
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
            Takeaway Order Placed
          </p>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight">
            {order.ticketNumber}
          </h2>
          <p className="mt-1.5 text-sm text-emerald-50">
            Show this pickup number at the {shopName} counter
          </p>
        </div>

        <div className="space-y-4 p-6">
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 text-sm">
            <div>
              <span className="block text-xs text-slate-500">Pickup Name</span>
              <span className="font-semibold text-slate-900">{order.customerName}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Pickup Window</span>
              <span className="font-semibold text-slate-900">{order.pickupLabel}</span>
            </div>
          </div>

          <div className="max-h-48 space-y-2 overflow-y-auto border-y border-slate-100 py-3">
            {order.items.map((item) => (
              <div key={item.lineId} className="flex justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <span className="font-semibold text-slate-800">
                    {item.quantity}x {item.name}
                  </span>
                  {item.curries && item.curries.length > 0 && (
                    <p className="text-xs font-medium text-amber-700">
                      Curries: {formatCurriesSummary(item.curries)}
                    </p>
                  )}
                  {item.addOns && item.addOns.length > 0 && (
                    <p className="text-xs text-slate-500">
                      + {item.addOns.map((a) => a.name).join(', ')}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-medium text-slate-700">
                  {formatAUD(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-base font-bold text-slate-900">
              <span>Total Paid at Counter</span>
              <span>{formatAUD(order.total)}</span>
            </div>
            {gstPercent > 0 && (
              <p className="text-right text-xs text-slate-400">
                Includes {gstPercent}% GST ({formatAUD(order.total * gstFraction)})
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
          >
            Done — Back to Menu
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// KITCHEN DOCKET PREVIEW MODAL (Printable Ticket)
// ============================================================================
function KitchenDocketModal({ order, shopConfig, onClose }) {
  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Kitchen docket preview"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Kitchen Docket Preview (80mm)
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close docket"
            className="rounded-lg p-1 text-slate-500 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="bg-stone-50 p-5 font-mono text-xs text-slate-900">
          <div className="border-b border-dashed border-slate-400 pb-3 text-center">
            <img
              src={IMAGES.logo}
              alt={`${shopConfig.shopName} logo`}
              className="mx-auto mb-1.5 h-12 w-12 rounded-lg bg-white object-contain p-0.5"
            />
            <p className="text-sm font-extrabold uppercase">{shopConfig.shopName}</p>
            <p className="mt-0.5 text-[11px]">{shopConfig.fullAddress}</p>
            <p className="mt-2 text-lg font-black">{order.ticketNumber}</p>
            <p className="text-[11px]">
              PICKUP: {order.pickupLabel} • {order.placedAt}
            </p>
          </div>

          <div className="border-b border-dashed border-slate-400 py-2.5">
            <p>
              <strong>CUSTOMER:</strong> {order.customerName}
            </p>
            {order.customerPhone && (
              <p>
                <strong>PHONE:</strong> {order.customerPhone}
              </p>
            )}
            <p>
              <strong>CUTLERY:</strong> {order.includeCutlery ? 'YES' : 'NO'}
            </p>
          </div>

          <div className="space-y-2 border-b border-dashed border-slate-400 py-3">
            {order.items.map((item) => (
              <div key={item.lineId}>
                <div className="flex justify-between font-bold">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span>{formatAUD(item.unitPrice * item.quantity)}</span>
                </div>
                {item.curries && item.curries.length > 0 && (
                  <p className="pl-3 text-[11px] font-bold">
                    * CURRIES: {formatCurriesSummary(item.curries)}
                  </p>
                )}
                {item.addOns && item.addOns.length > 0 && (
                  <p className="pl-3 text-[11px]">
                    + {item.addOns.map((a) => a.name).join(', ')}
                  </p>
                )}
                {item.notes && (
                  <p className="pl-3 text-[11px] font-bold">NOTE: {item.notes}</p>
                )}
              </div>
            ))}
          </div>

          <div className="pt-3 text-right">
            <p className="text-sm font-black">TOTAL: {formatAUD(order.total)}</p>
          </div>
        </div>

        <div className="flex gap-2 border-t border-stone-200 p-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            <span>Print Docket</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-stone-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// STORE MANAGER PANEL (Menu Editor + Shop Settings + Live Kitchen Queue)
// ============================================================================
function StoreManagerView({
  menuItems,
  onSaveMenuItem,
  onToggleAvailability,
  onDeleteMenuItem,
  onBulkImportMenu,
  onSeedToSupabase,
  shopConfig,
  onUpdateShopConfig,
  orders,
  onUpdateOrderStatus,
  onResetDefaults,
  soundEnabled,
  setSoundEnabled,
  staffSession,
  onSignOut,
  showToast,
}) {
  const [activeTab, setActiveTab] = useState('kitchen');
  const [editingId, setEditingId] = useState(null);
  const [docketOrder, setDocketOrder] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');

  const emptyForm = {
    name: '',
    category: 'Curries',
    price: '',
    description: '',
    imageKey: 'curry',
    tag: '',
    vegetarian: false,
    glutenFree: false,
    customizable: true,
    available: true,
  };
  const [form, setForm] = useState(emptyForm);

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      price: String(item.price),
      description: item.description,
      imageKey: item.imageKey || 'none',
      tag: item.tags && item.tags[0] ? item.tags[0] : '',
      vegetarian: Boolean(item.vegetarian),
      glutenFree: Boolean(item.glutenFree),
      customizable: Boolean(item.customizable),
      available: item.available !== false,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const trimmedName = form.name.trim();
    const parsedPrice = parseFloat(form.price);
    if (!trimmedName || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      showToast('Enter a dish name and valid price');
      return;
    }

    const itemPayload = {
      id: editingId || `dish-${Date.now()}`,
      name: trimmedName,
      category: form.category.trim() || 'Specials',
      price: Number(parsedPrice.toFixed(2)),
      description: form.description.trim() || 'Freshly prepared to order.',
      imageKey: form.imageKey,
      tags: form.tag.trim() ? [form.tag.trim()] : [],
      vegetarian: form.vegetarian,
      glutenFree: form.glutenFree,
      customizable: form.customizable,
      available: form.available,
    };

    onSaveMenuItem(itemPayload, Boolean(editingId));
    cancelEdit();
  }

  function handleExportJSON() {
    const payload = JSON.stringify({ shopConfig, menuItems }, null, 2);
    copyTextFallback(payload).then(() => {
      showToast('Copied menu & settings JSON to clipboard');
    });
  }

  function handleImportJSON(event) {
    event.preventDefault();
    try {
      const parsed = JSON.parse(importText);
      if (Array.isArray(parsed)) {
        onBulkImportMenu(parsed, null);
      } else if (parsed && Array.isArray(parsed.menuItems)) {
        onBulkImportMenu(parsed.menuItems, parsed.shopConfig || null);
      } else {
        setImportError('JSON must be a menu array or { shopConfig, menuItems }.');
        return;
      }
      setImportOpen(false);
      setImportText('');
      setImportError('');
    } catch {
      setImportError('Invalid JSON format. Please check your syntax.');
    }
  }

  const activeOrderCount = orders.filter((o) => o.status !== 'Collected').length;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      {/* Live Connection & Chime Status Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          {isSupabaseConfigured ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
              <Wifi className="h-4 w-4" />
              Supabase Live Sync Connected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-700">
              <WifiOff className="h-4 w-4" />
              Local Demo Mode (add .env.local to connect Supabase)
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playOrderChime();
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold transition ${
              soundEnabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-stone-200 bg-stone-50 text-slate-600'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>Chime On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span>Chime Muted</span>
              </>
            )}
          </button>

          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={onSeedToSupabase}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-stone-100"
            >
              <Database className="h-3.5 w-3.5" />
              <span>Sync Menu to Cloud</span>
            </button>
          )}

          {staffSession && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('kitchen')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'kitchen'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-stone-100'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>Kitchen Queue</span>
            {activeOrderCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[11px] font-bold text-white">
                {activeOrderCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('menu')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'menu'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-stone-100'
            }`}
          >
            <Pencil className="h-4 w-4" />
            <span>Menu Editor ({menuItems.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'settings'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-stone-100'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Shop Settings</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Copy JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setImportOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-100"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {/* Optional JSON Import Box */}
      {importOpen && (
        <form
          onSubmit={handleImportJSON}
          className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/50 p-4"
        >
          <label
            htmlFor="json-import-box"
            className="block text-xs font-bold text-slate-800"
          >
            Paste Exported Menu JSON
          </label>
          <textarea
            id="json-import-box"
            rows={4}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='Paste JSON copied from "Copy JSON"...'
            className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 font-mono text-xs text-slate-800 focus:border-amber-600 focus:outline-none"
          />
          {importError && (
            <p className="mt-1 text-xs font-semibold text-rose-600">{importError}</p>
          )}
          <div className="mt-2 flex gap-2">
            <button
              type="submit"
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              Load Menu
            </button>
            <button
              type="button"
              onClick={() => {
                setImportOpen(false);
                setImportError('');
              }}
              className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: KITCHEN QUEUE */}
      {activeTab === 'kitchen' && (
        <div className="mt-5">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
              <ClipboardList className="mx-auto h-10 w-10 text-stone-300" />
              <p className="mt-3 text-sm font-bold text-slate-700">
                No incoming orders yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                New customer orders will appear here automatically with an audio chime.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {orders.map((order) => {
                const currentStatus = order.status || 'New';
                const currentIdx = ORDER_STATUS_FLOW.indexOf(currentStatus);
                const nextStatus =
                  currentIdx >= 0 && currentIdx < ORDER_STATUS_FLOW.length - 1
                    ? ORDER_STATUS_FLOW[currentIdx + 1]
                    : null;

                const statusBadgeStyle =
                  currentStatus === 'New'
                    ? 'bg-amber-100 text-amber-800'
                    : currentStatus === 'Preparing'
                    ? 'bg-sky-100 text-sky-800'
                    : currentStatus === 'Ready'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-200 text-stone-600';

                return (
                  <div
                    key={order.id}
                    className="flex flex-col rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-base font-black text-slate-900">
                          {order.ticketNumber}
                        </span>
                        <p className="text-xs font-semibold text-slate-600">
                          {order.customerName} • {order.pickupLabel}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Placed {order.placedAt}
                          {order.customerPhone ? ` • ${order.customerPhone}` : ''}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusBadgeStyle}`}
                      >
                        {currentStatus}
                      </span>
                    </div>

                    <ul className="mt-3 flex-1 space-y-1.5 border-y border-stone-100 py-3 text-xs">
                      {order.items.map((item) => (
                        <li key={item.lineId}>
                          <span className="font-bold text-slate-900">
                            {item.quantity}x {item.name}
                          </span>
                          {item.curries && item.curries.length > 0 && (
                            <p className="font-semibold text-amber-700">
                              Curries: {formatCurriesSummary(item.curries)}
                            </p>
                          )}
                          {item.addOns && item.addOns.length > 0 && (
                            <p className="text-slate-500">
                              + {item.addOns.map((a) => a.name).join(', ')}
                            </p>
                          )}
                          {item.notes && (
                            <p className="font-semibold text-rose-600">
                              Note: {item.notes}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDocketOrder(order)}
                        className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-100"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Docket</span>
                      </button>

                      {nextStatus ? (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, nextStatus)}
                          className="flex-1 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-amber-600"
                        >
                          Mark {nextStatus}
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400">
                          Completed
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MENU EDITOR */}
      {activeTab === 'menu' && (
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleFormSubmit}
            className="h-fit space-y-3.5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingId ? 'Edit Menu Item' : 'Add New Dish'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="text-xs font-semibold text-slate-500 hover:underline"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Dish Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Chicken Tikka Masala"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Category *
                </label>
                <input
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Curries, Combos..."
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Price (AUD) *
                </label>
                <input
                  type="number"
                  step="0.10"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="18.90"
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Description
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Short appetizing description for customers..."
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Photo Style
                </label>
                <select
                  value={form.imageKey}
                  onChange={(e) => setForm({ ...form, imageKey: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                >
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Badge Label (optional)
                </label>
                <input
                  type="text"
                  value={form.tag}
                  onChange={(e) => setForm({ ...form, tag: e.target.value })}
                  placeholder="Popular, Spicy, New..."
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-slate-700">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.vegetarian}
                  onChange={(e) =>
                    setForm({ ...form, vegetarian: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-stone-300 text-amber-600"
                />
                Vegetarian (V)
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.glutenFree}
                  onChange={(e) =>
                    setForm({ ...form, glutenFree: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-stone-300 text-amber-600"
                />
                Gluten-Free (GF)
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.customizable}
                  onChange={(e) =>
                    setForm({ ...form, customizable: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-stone-300 text-amber-600"
                />
                Spice & Add-ons Modal
              </label>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-amber-600 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-amber-700"
            >
              {editingId ? 'Save Dish Changes' : 'Add Dish to Live Menu'}
            </button>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            {menuItems.map((item) => {
              const isSoldOut = item.available === false;
              return (
                <div
                  key={item.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                    isSoldOut
                      ? 'border-stone-200 bg-stone-100/80 opacity-75'
                      : 'border-stone-200 bg-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {item.name}
                      </span>
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {item.category}
                      </span>
                      <span className="text-sm font-extrabold text-amber-700">
                        {formatAUD(item.price)}
                      </span>
                      {isSoldOut && (
                        <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                          Sold Out
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleAvailability(item)}
                      title={isSoldOut ? 'Mark available' : 'Mark sold out'}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-100"
                    >
                      {isSoldOut ? (
                        <>
                          <Eye className="h-3.5 w-3.5 text-emerald-600" />
                          <span>In Stock</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                          <span>Sold Out</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      aria-label={`Edit ${item.name}`}
                      className="rounded-lg border border-stone-200 bg-white p-1.5 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteMenuItem(item.id);
                        if (editingId === item.id) cancelEdit();
                      }}
                      aria-label={`Delete ${item.name}`}
                      className="rounded-lg border border-stone-200 bg-white p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SHOP SETTINGS */}
      {activeTab === 'settings' && (
        <div className="mt-5 max-w-2xl rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900">
            Shop Branding & Order Rules
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Changes update the live Customer Menu immediately.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Shop Name
              </label>
              <input
                type="text"
                value={shopConfig.shopName}
                onChange={(e) =>
                  onUpdateShopConfig({ ...shopConfig, shopName: e.target.value })
                }
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Order Ticket Prefix
              </label>
              <input
                type="text"
                value={shopConfig.ticketPrefix}
                onChange={(e) =>
                  onUpdateShopConfig({
                    ...shopConfig,
                    ticketPrefix: e.target.value.toUpperCase().slice(0, 5),
                  })
                }
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm uppercase focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Store Address
              </label>
              <input
                type="text"
                value={shopConfig.fullAddress}
                onChange={(e) =>
                  onUpdateShopConfig({ ...shopConfig, fullAddress: e.target.value })
                }
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Estimated Prep Time
              </label>
              <input
                type="text"
                value={shopConfig.prepTime}
                onChange={(e) =>
                  onUpdateShopConfig({ ...shopConfig, prepTime: e.target.value })
                }
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                GST Included (%)
              </label>
              <input
                type="number"
                min="0"
                max="30"
                value={shopConfig.gstPercent}
                onChange={(e) =>
                  onUpdateShopConfig({
                    ...shopConfig,
                    gstPercent: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      <KitchenDocketModal
        order={docketOrder}
        shopConfig={shopConfig}
        onClose={() => setDocketOrder(null)}
      />
    </main>
  );
}

// ============================================================================
// MAIN APP
// ============================================================================
export default function App() {
  const [appMode, setAppMode] = useState('customer');
  const [staffSession, setStaffSession] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [menuItems, setMenuItems] = useState(() =>
    safeLoadJSON(MENU_STORAGE_KEY, DEFAULT_MENU_ITEMS)
  );
  const [shopConfig, setShopConfig] = useState(() =>
    safeLoadJSON(CONFIG_STORAGE_KEY, DEFAULT_SHOP_CONFIG)
  );
  const [cart, setCart] = useState(() => safeLoadJSON(CART_STORAGE_KEY, []));
  const [orders, setOrders] = useState(() => safeLoadJSON(ORDERS_STORAGE_KEY, []));

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeSidebarCat, setActiveSidebarCat] = useState('Featured items');
  const carouselRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [gfOnly, setGfOnly] = useState(false);

  const [activeItem, setActiveItem] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Checkout form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [pickupSlot, setPickupSlot] = useState('asap');
  const [includeCutlery, setIncludeCutlery] = useState(true);
  const [checkoutError, setCheckoutError] = useState('');

  function showToast(msg) {
    setToastMessage(msg);
  }

  // 1. Check Supabase Auth session + load public Menu & Shop Config
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth.getSession().then(({ data }) => {
      setStaffSession(data.session || null);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setStaffSession(session || null);
      }
    );

    supabase
      .from('menu_items')
      .select('*')
      .order('category', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data && data.length > 0) {
          setMenuItems(data.map(mapDbMenuItem));
        }
      });

    supabase
      .from('shop_config')
      .select('config')
      .eq('id', 'default')
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data && data.config) {
          setShopConfig((prev) => ({ ...prev, ...data.config }));
        }
      });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // 2. When logged in as staff, load live Orders and subscribe to Realtime
  useEffect(() => {
    if (!isSupabaseConfigured || !staffSession) return undefined;

    supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data, error }) => {
        if (!error && data) {
          setOrders(data.map(mapDbOrder));
        }
      });

    const channel = supabase
      .channel('kitchen-orders-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          const incoming = mapDbOrder(payload.new);
          setOrders((prev) => {
            if (prev.some((o) => o.id === incoming.id)) return prev;
            return [incoming, ...prev];
          });
          if (soundEnabled) playOrderChime();
          showToast(`New order ${incoming.ticketNumber} from ${incoming.customerName}`);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        (payload) => {
          const updated = mapDbOrder(payload.new);
          setOrders((prev) =>
            prev.map((o) => (o.id === updated.id ? updated : o))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [staffSession, soundEnabled]);

  // 3. Persist local fallback state
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      if (!isSupabaseConfigured) {
        window.localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(menuItems));
        window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(shopConfig));
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
      }
    } catch {
      // Ignore storage write errors.
    }
  }, [cart, menuItems, shopConfig, orders]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 2500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const categories = useMemo(() => {
    const present = Array.from(new Set(menuItems.map((m) => m.category)));
    const ordered = CATEGORY_ORDER.filter((c) => present.includes(c));
    const extras = present.filter((c) => !CATEGORY_ORDER.includes(c));
    return ['All', ...ordered, ...extras];
  }, [menuItems]);

  function addLineToCart(newLine) {
    setCart((prev) => {
      const existing = prev.find((item) => item.lineId === newLine.lineId);
      if (existing) {
        return prev.map((item) =>
          item.lineId === newLine.lineId
            ? { ...item, quantity: item.quantity + newLine.quantity }
            : item
        );
      }
      return [...prev, newLine];
    });
    showToast(`Added ${newLine.name} to order`);
  }

  function handleQuickAdd(item) {
    if (item.available === false) return;
    if (item.customizable || item.curryRule) {
      setActiveItem(item);
      return;
    }
    addLineToCart({
      lineId: `${item.id}-standard`,
      itemId: item.id,
      name: item.name,
      basePrice: item.price,
      unitPrice: item.price,
      quantity: 1,
      curries: [],
      addOns: [],
      notes: '',
    });
  }

  function updateCartQuantity(lineId, delta) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.lineId === lineId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeCartItem(lineId) {
    setCart((prev) => prev.filter((item) => item.lineId !== lineId));
  }


  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (vegOnly && !item.vegetarian) return false;
      if (gfOnly && !item.glutenFree) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, searchQuery, vegOnly, gfOnly]);

  const groupedMenu = useMemo(() => {
    const groups = [];
    const catList = categories.filter((c) => c !== 'All');
    catList.forEach((cat) => {
      const itemsInCat = filteredMenu.filter((item) => item.category === cat);
      if (itemsInCat.length > 0) {
        groups.push({ category: cat, items: itemsInCat });
      }
    });
    return groups;
  }, [categories, filteredMenu]);

  const featuredItems = useMemo(() => {
    return FEATURED_CONFIG.map((cfg) => {
      const found = menuItems.find((m) => m.id === cfg.id && m.available !== false);
      return found ? { ...found, featuredBadge: cfg.badge } : null;
    }).filter(Boolean);
  }, [menuItems]);

  function scrollToCategorySection(catName) {
    setActiveSidebarCat(catName);
    setSelectedCategory('All');
    const targetId =
      catName === 'Featured items' ? 'cat-featured-items' : slugifyCategory(catName);
    setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 30);
  }

  function scrollCarousel(direction) {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: direction * 300,
      behavior: 'smooth',
    });
  }

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const discount = 0;
  const total = subtotal;
  const gstFraction =
    shopConfig.gstPercent > 0
      ? shopConfig.gstPercent / (100 + shopConfig.gstPercent)
      : 0;
  const gstIncluded = total * gstFraction;

  async function handlePlaceOrder(event) {
    event.preventDefault();
    if (cart.length === 0 || submittingOrder) return;
    if (!customerName.trim()) {
      setCheckoutError('Please enter your name for pickup.');
      return;
    }

    setSubmittingOrder(true);
    setCheckoutError('');

    const slotObj =
      PICKUP_SLOTS.find((s) => s.id === pickupSlot) || PICKUP_SLOTS[0];
    const prefix = shopConfig.ticketPrefix || 'MQ';
    const ticketNumber = `#${prefix}-${Math.floor(100 + Math.random() * 900)}`;

    const localOrder = {
      id: `${Date.now()}`,
      ticketNumber,
      status: 'New',
      placedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      pickupLabel: slotObj.label,
      includeCutlery,
      promoCode: '',
      subtotal,
      discount,
      total,
      items: cart,
    };

    if (isSupabaseConfigured) {
      const { error } = await supabase.from('orders').insert([
        {
          ticket_number: ticketNumber,
          status: 'New',
          customer_name: localOrder.customerName,
          customer_phone: localOrder.customerPhone,
          pickup_label: localOrder.pickupLabel,
          include_cutlery: localOrder.includeCutlery,
          promo_code: localOrder.promoCode,
          subtotal: localOrder.subtotal,
          discount: localOrder.discount,
          total: localOrder.total,
          items: localOrder.items,
        },
      ]);

      if (error) {
        setSubmittingOrder(false);
        setCheckoutError('Could not send order right now. Please try again.');
        return;
      }
    }

    setOrders((prev) => [localOrder, ...prev]);
    setCart([]);
    setCartOpen(false);
    setConfirmedOrder(localOrder);
    setSubmittingOrder(false);
  }

  async function handleUpdateOrderStatus(orderId, nextStatus) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );
    if (isSupabaseConfigured) {
      await supabase.from('orders').update({ status: nextStatus }).eq('id', orderId);
    }
    showToast(`Order marked ${nextStatus}`);
  }

  async function handleSaveMenuItem(itemPayload, isEdit) {
    setMenuItems((prev) =>
      isEdit
        ? prev.map((m) => (m.id === itemPayload.id ? itemPayload : m))
        : [itemPayload, ...prev]
    );
    if (isSupabaseConfigured) {
      await supabase.from('menu_items').upsert([toDbMenuItem(itemPayload)]);
    }
    showToast(isEdit ? `Updated "${itemPayload.name}"` : `Added "${itemPayload.name}"`);
  }

  async function handleToggleAvailability(item) {
    const updated = { ...item, available: item.available === false };
    setMenuItems((prev) => prev.map((m) => (m.id === item.id ? updated : m)));
    if (isSupabaseConfigured) {
      await supabase
        .from('menu_items')
        .update({ available: updated.available })
        .eq('id', item.id);
    }
  }

  async function handleDeleteMenuItem(id) {
    setMenuItems((prev) => prev.filter((m) => m.id !== id));
    if (isSupabaseConfigured) {
      await supabase.from('menu_items').delete().eq('id', id);
    }
    showToast('Dish removed from menu');
  }

  async function handleUpdateShopConfig(nextConfig) {
    setShopConfig(nextConfig);
    if (isSupabaseConfigured) {
      await supabase
        .from('shop_config')
        .upsert([{ id: 'default', config: nextConfig }]);
    }
  }

  async function handleSeedToSupabase() {
    if (!isSupabaseConfigured) return;
    const { error: menuErr } = await supabase
      .from('menu_items')
      .upsert(menuItems.map(toDbMenuItem));
    const { error: cfgErr } = await supabase
      .from('shop_config')
      .upsert([{ id: 'default', config: shopConfig }]);

    if (menuErr || cfgErr) {
      showToast('Sync failed — check staff sign-in and RLS policies');
    } else {
      showToast('Synced menu & shop settings to Supabase');
    }
  }

  async function handleBulkImportMenu(importedItems, importedConfig) {
    setMenuItems(importedItems);
    if (importedConfig) {
      const merged = { ...shopConfig, ...importedConfig };
      setShopConfig(merged);
      if (isSupabaseConfigured) {
        await supabase.from('shop_config').upsert([{ id: 'default', config: merged }]);
      }
    }
    if (isSupabaseConfigured) {
      await supabase.from('menu_items').upsert(importedItems.map(toDbMenuItem));
    }
    showToast('Menu imported successfully');
  }

  function handleReorder(pastOrder) {
    setCart(pastOrder.items);
    setHistoryOpen(false);
    setAppMode('customer');
    setCartOpen(true);
    showToast(`Loaded order ${pastOrder.ticketNumber} into your bag`);
  }

  function handleResetDefaults() {
    setMenuItems(DEFAULT_MENU_ITEMS);
    setShopConfig(DEFAULT_SHOP_CONFIG);
    setSelectedCategory('All');
    showToast('Restored default menu and settings');
  }

  async function handleSignOut() {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setStaffSession(null);
    setAppMode('customer');
    showToast('Signed out');
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-24 text-slate-900">
      {/* Top Navigation Bar */}
      <nav className="no-print sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={IMAGES.logo}
              alt={`${shopConfig.shopName} logo`}
              className="h-11 w-11 shrink-0 rounded-xl border border-stone-200 bg-white object-contain p-0.5 shadow-sm"
            />
            <div className="min-w-0">
              <div className="truncate text-base font-extrabold tracking-tight text-slate-900">
                {shopConfig.shopName}
              </div>
              <div className="truncate text-xs text-slate-500">
                {shopConfig.shortLocation}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() =>
                setAppMode((m) => (m === 'customer' ? 'manager' : 'customer'))
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition sm:text-sm ${
                appMode === 'manager'
                  ? 'border-amber-600 bg-amber-50 text-amber-800'
                  : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-100'
              }`}
            >
              {appMode === 'manager' ? (
                <>
                  <Store className="h-4 w-4" />
                  <span>Customer Menu</span>
                </>
              ) : (
                <>
                  <Settings className="h-4 w-4" />
                  <span>Store Manager</span>
                </>
              )}
            </button>

            {appMode === 'customer' && (
              <>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-stone-100 sm:text-sm"
                >
                  <Receipt className="h-4 w-4 text-slate-500" />
                  <span className="hidden sm:inline">Orders</span>
                  {orders.length > 0 && (
                    <span className="rounded-full bg-stone-200 px-1.5 py-0.5 text-[11px] font-bold text-slate-700">
                      {orders.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700 sm:text-sm"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    {totalItems > 0 ? `${totalItems} • ${formatAUD(total)}` : 'Bag'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {appMode === 'manager' ? (
        isSupabaseConfigured && !staffSession ? (
          <StaffLoginForm
            onLoginSuccess={setStaffSession}
            showToast={showToast}
          />
        ) : (
          <StoreManagerView
            menuItems={menuItems}
            onSaveMenuItem={handleSaveMenuItem}
            onToggleAvailability={handleToggleAvailability}
            onDeleteMenuItem={handleDeleteMenuItem}
            onBulkImportMenu={handleBulkImportMenu}
            onSeedToSupabase={handleSeedToSupabase}
            shopConfig={shopConfig}
            onUpdateShopConfig={handleUpdateShopConfig}
            orders={orders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onResetDefaults={handleResetDefaults}
            soundEnabled={soundEnabled}
            setSoundEnabled={setSoundEnabled}
            staffSession={staffSession}
            onSignOut={handleSignOut}
            showToast={showToast}
          />
        )
      ) : (
        <>
          {/* Uber Eats Style Two-Column Menu Layout */}
          <div className="mx-auto max-w-7xl px-4 pt-5">
            {/* Compact Store Banner */}
            <header className="relative overflow-hidden rounded-2xl bg-slate-900 shadow-md">
              <img
                src={IMAGES.hero}
                alt={`${shopConfig.shopName} takeaway spread`}
                className="h-40 w-full object-cover opacity-80 sm:h-52"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
                <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/40 backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{shopConfig.bannerTagline}</span>
                </div>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {shopConfig.shopName}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-stone-200 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-amber-400" />
                    {shopConfig.fullAddress}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-emerald-400" />
                    Pickup ready in {shopConfig.prepTime} • 10:30 am – 8:30 pm
                  </span>
                </div>
              </div>
            </header>

            {/* Two-Column Body: Left Sticky Category Sidebar + Right Menu Stream */}
            <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
              {/* Left Sticky Category Sidebar (Desktop) */}
              <aside className="hidden w-56 shrink-0 lg:sticky lg:top-20 lg:block">
                <div className="rounded-2xl border border-stone-200 bg-white py-3 shadow-sm">
                  <div className="px-4 pb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Menu Categories
                  </div>
                  <nav aria-label="Menu categories" className="space-y-0.5">
                    {!searchQuery && !vegOnly && !gfOnly && featuredItems.length > 0 && (
                      <button
                        type="button"
                        onClick={() => scrollToCategorySection('Featured items')}
                        className={`flex w-full items-center justify-between px-4 py-2 text-left text-sm transition ${
                          activeSidebarCat === 'Featured items'
                            ? 'border-l-4 border-slate-900 bg-stone-100 font-bold text-slate-900'
                            : 'border-l-4 border-transparent text-slate-600 hover:bg-stone-50 hover:text-slate-900'
                        }`}
                      >
                        <span>Featured items</span>
                      </button>
                    )}
                    {groupedMenu.map((group) => {
                      const isActive = activeSidebarCat === group.category;
                      return (
                        <button
                          key={group.category}
                          type="button"
                          onClick={() => scrollToCategorySection(group.category)}
                          className={`flex w-full items-center justify-between px-4 py-2 text-left text-sm transition ${
                            isActive
                              ? 'border-l-4 border-slate-900 bg-stone-100 font-bold text-slate-900'
                              : 'border-l-4 border-transparent text-slate-600 hover:bg-stone-50 hover:text-slate-900'
                          }`}
                        >
                          <span className="truncate">{group.category}</span>
                          <span className="ml-2 text-xs text-slate-400">
                            {group.items.length}
                          </span>
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </aside>

              {/* Right Main Menu Column */}
              <main className="min-w-0 flex-1">
                {/* In-Store Search Bar & Dietary Filters */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`Search in ${shopConfig.shopName}`}
                      aria-label="Search menu"
                      className="w-full rounded-full border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 shadow-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVegOnly((v) => !v)}
                      className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                        vegOnly
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-stone-200 bg-white text-slate-600 hover:bg-stone-100'
                      }`}
                    >
                      Vegetarian (V)
                    </button>
                    <button
                      type="button"
                      onClick={() => setGfOnly((v) => !v)}
                      className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                        gfOnly
                          ? 'border-amber-600 bg-amber-50 text-amber-900'
                          : 'border-stone-200 bg-white text-slate-600 hover:bg-stone-100'
                      }`}
                    >
                      Gluten-Free (GF)
                    </button>
                  </div>
                </div>

                {/* Mobile Horizontal Category Jump Bar */}
                <div className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:hidden">
                  {categories.map((category) => {
                    const active = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'border border-stone-200 bg-white text-slate-600'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                {/* Featured Items Horizontal Carousel (Uber Eats Protocol) */}
                {!searchQuery &&
                  !vegOnly &&
                  !gfOnly &&
                  selectedCategory === 'All' &&
                  featuredItems.length > 0 && (
                    <section
                      id="cat-featured-items"
                      className="mt-6 scroll-mt-24"
                      aria-label="Featured items"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                          Featured items
                        </h2>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => scrollCarousel(-1)}
                            aria-label="Previous featured items"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 shadow-sm transition hover:bg-stone-100"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollCarousel(1)}
                            aria-label="Next featured items"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 shadow-sm transition hover:bg-stone-100"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div
                        ref={carouselRef}
                        className="flex gap-3.5 overflow-x-auto pb-2"
                      >
                        {featuredItems.map((item) => {
                          const photo = getItemImage(item);
                          return (
                            <div
                              key={item.id}
                              onClick={() => handleQuickAdd(item)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleQuickAdd(item);
                                }
                              }}
                              className="group w-44 shrink-0 cursor-pointer sm:w-48"
                            >
                              <div className="relative h-36 w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                                {photo ? (
                                  <img
                                    src={photo}
                                    alt={item.name}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-amber-50 to-stone-100">
                                    <img
                                      src={IMAGES.logo}
                                      alt={item.name}
                                      className="h-14 w-14 object-contain opacity-85"
                                    />
                                  </div>
                                )}
                                {item.featuredBadge && (
                                  <span className="absolute left-2 top-2 rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                                    {item.featuredBadge}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleQuickAdd(item);
                                  }}
                                  aria-label={`Add ${item.name}`}
                                  className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-900 shadow-md ring-1 ring-black/5 transition hover:bg-slate-900 hover:text-white"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                              <p className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-slate-900">
                                {item.name}
                              </p>
                              <p className="mt-0.5 text-sm font-semibold text-slate-700">
                                {formatAUD(item.price)}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                {/* Stacked Category Sections with Uber Eats 2-Column Horizontal Cards */}
                {groupedMenu.length === 0 ? (
                  <div className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      No dishes match your current filters.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('All');
                        setSearchQuery('');
                        setVegOnly(false);
                        setGfOnly(false);
                      }}
                      className="mt-3 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="mt-7 space-y-9">
                    {groupedMenu.map((group) => (
                      <section
                        key={group.category}
                        id={slugifyCategory(group.category)}
                        className="scroll-mt-24"
                        aria-label={group.category}
                      >
                        <div className="mb-3.5 flex items-baseline justify-between border-b border-stone-200 pb-2">
                          <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                            {group.category}
                          </h2>
                          <span className="text-xs font-semibold text-slate-400">
                            {group.items.length}{' '}
                            {group.items.length === 1 ? 'item' : 'items'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                          {group.items.map((item) => {
                            const photo = getItemImage(item);
                            const isSoldOut = item.available === false;
                            return (
                              <article
                                key={item.id}
                                onClick={() => !isSoldOut && handleQuickAdd(item)}
                                className={`group flex justify-between gap-3 rounded-2xl border bg-white p-3.5 transition ${
                                  isSoldOut
                                    ? 'cursor-not-allowed border-stone-200 opacity-60'
                                    : 'cursor-pointer border-stone-200/90 hover:border-slate-300 hover:shadow-md'
                                }`}
                              >
                                {/* Left Side: Title, Price, 2-line Description & Badges */}
                                <div className="flex min-w-0 flex-1 flex-col justify-between">
                                  <div>
                                    <h3 className="text-sm font-bold leading-snug text-slate-900 sm:text-[15px]">
                                      {item.name}
                                    </h3>
                                    <p className="mt-0.5 text-sm font-bold text-slate-800">
                                      {formatAUD(item.price)}
                                    </p>
                                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                                      {item.description}
                                    </p>
                                  </div>

                                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                    {isSoldOut && (
                                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                        Sold Out
                                      </span>
                                    )}
                                    {item.tags && item.tags.length > 0 && !isSoldOut && (
                                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                        {item.tags[0]}
                                      </span>
                                    )}
                                    {item.vegetarian && (
                                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                        V
                                      </span>
                                    )}
                                    {item.glutenFree && (
                                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                                        GF
                                      </span>
                                    )}
                                    {item.curryRule && (
                                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                                        Choose {item.curryRule.count}{' '}
                                        {item.curryRule.count === 1 ? 'Curry' : 'Curries'}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Right Side: Square Photo Thumbnail + Floating Circular '+' Button */}
                                <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-stone-100 bg-stone-100">
                                  {photo ? (
                                    <img
                                      src={photo}
                                      alt={item.name}
                                      className={`h-full w-full object-cover transition duration-300 ${
                                        isSoldOut ? 'grayscale' : 'group-hover:scale-105'
                                      }`}
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-stone-50 to-amber-50/60">
                                      <img
                                        src={IMAGES.logo}
                                        alt={item.name}
                                        className="h-12 w-12 object-contain opacity-75"
                                      />
                                    </div>
                                  )}

                                  {!isSoldOut && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleQuickAdd(item);
                                      }}
                                      aria-label={`Add ${item.name}`}
                                      className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-900 shadow-md ring-1 ring-black/10 transition hover:bg-slate-900 hover:text-white active:scale-95"
                                    >
                                      <Plus className="h-4 w-4" />
                                    </button>
                                  )}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </main>
            </div>
          </div>
        </>
      )}

      {/* Mobile Floating Bag Bar */}
      {appMode === 'customer' && totalItems > 0 && !cartOpen && (
        <div className="no-print fixed bottom-4 left-4 right-4 z-30 mx-auto max-w-md sm:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-amber-600 px-5 py-3.5 text-sm font-bold text-white shadow-xl shadow-amber-900/25"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              <span>View Order ({totalItems})</span>
            </span>
            <span>{formatAUD(total)}</span>
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="no-print fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toastMessage}
        </div>
      )}

      {/* Customisation Modal */}
      <CustomizeModal
        item={activeItem}
        onClose={() => setActiveItem(null)}
        onConfirm={addLineToCart}
      />

      {/* Order Confirmation Modal */}
      <OrderConfirmationModal
        order={confirmedOrder}
        shopName={shopConfig.shopName}
        gstPercent={shopConfig.gstPercent}
        onClose={() => setConfirmedOrder(null)}
      />

      {/* Slide-Over Cart & Checkout Drawer */}
      {cartOpen && (
        <div
          className="no-print fixed inset-0 z-40 flex justify-end bg-slate-950/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Takeaway order bag"
        >
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Your Takeaway Bag
                </h2>
                <p className="text-xs text-slate-500">
                  Pickup at {shopConfig.shopName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close bag"
                className="rounded-full p-2 text-slate-500 transition hover:bg-stone-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 text-stone-400">
                  <ShoppingBag className="h-7 w-7" />
                </div>
                <p className="mt-4 text-base font-bold text-slate-800">
                  Your bag is empty
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Add curries, biryani, or snacks from the menu to start your pickup order.
                </p>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="mt-5 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-700"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <form
                onSubmit={handlePlaceOrder}
                className="flex flex-1 flex-col overflow-hidden"
              >
                <div className="flex-1 space-y-5 overflow-y-auto p-5">
                  <ul className="space-y-3">
                    {cart.map((item) => (
                      <li
                        key={item.lineId}
                        className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900">
                              {item.name}
                            </p>
                            {item.curries && item.curries.length > 0 && (
                              <p className="text-xs font-semibold text-amber-700">
                                Curries: {formatCurriesSummary(item.curries)}
                              </p>
                            )}
                            {item.addOns.length > 0 && (
                              <p className="text-xs text-slate-500">
                                + {item.addOns.map((a) => a.name).join(', ')}
                              </p>
                            )}
                            {item.notes && (
                              <p className="mt-0.5 text-xs italic text-slate-500">
                                “{item.notes}”
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 text-sm font-bold text-slate-900">
                            {formatAUD(item.unitPrice * item.quantity)}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center rounded-lg border border-stone-200 bg-white">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.lineId, -1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="p-1.5 text-slate-600 hover:bg-stone-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-bold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.lineId, 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="p-1.5 text-slate-600 hover:bg-stone-100"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeCartItem(item.lineId)}
                            aria-label={`Remove ${item.name}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  

                  {/* Pickup Details */}
                  <div className="space-y-3 rounded-2xl border border-stone-200 p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Pickup Details
                    </h3>

                    <div>
                      <label
                        htmlFor="pickup-slot"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        When would you like to pick up?
                      </label>
                      <select
                        id="pickup-slot"
                        value={pickupSlot}
                        onChange={(e) => setPickupSlot(e.target.value)}
                        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-amber-600 focus:outline-none"
                      >
                        {PICKUP_SLOTS.map((slot) => (
                          <option key={slot.id} value={slot.id}>
                            {slot.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="customer-name"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        Your Name *
                      </label>
                      <input
                        id="customer-name"
                        type="text"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (checkoutError) setCheckoutError('');
                        }}
                        placeholder="e.g. Priya"
                        className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-amber-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="customer-phone"
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        Mobile Number (optional for SMS when ready)
                      </label>
                      <input
                        id="customer-phone"
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="04XX XXX XXX"
                        className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-amber-600 focus:outline-none"
                      />
                    </div>

                    <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={includeCutlery}
                        onChange={(e) => setIncludeCutlery(e.target.checked)}
                        className="h-4 w-4 rounded border-stone-300 text-amber-600 focus:ring-amber-600"
                      />
                      <span>Include wooden cutlery & napkins</span>
                    </label>

                    {checkoutError && (
                      <p className="text-xs font-semibold text-rose-600">
                        {checkoutError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t border-stone-200 bg-stone-50 p-5">
                  <div className="space-y-1.5 text-sm">
</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1 text-base font-extrabold text-slate-900">
                      <span>Total (Pay at Counter)</span>
                      <span>{formatAUD(total)}</span>
                    </div>
                    {shopConfig.gstPercent > 0 && (
                      <p className="text-right text-[11px] text-slate-400">
                        Includes {shopConfig.gstPercent}% GST ({formatAUD(gstIncluded)})
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="mt-4 w-full rounded-xl bg-amber-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700 active:scale-[0.99] disabled:opacity-50"
                  >
                    {submittingOrder
                      ? 'Sending Order...'
                      : `Place Pickup Order • ${formatAUD(total)}`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Past Orders Drawer */}
      {historyOpen && (
        <div
          className="no-print fixed inset-0 z-40 flex justify-end bg-slate-950/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Order history"
        >
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                Recent Takeaway Orders
              </h2>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close order history"
                className="rounded-full p-2 text-slate-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {orders.length === 0 ? (
                <div className="py-12 text-center">
                  <Receipt className="mx-auto h-10 w-10 text-stone-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    No orders placed yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Completed pickup orders will appear here for quick reordering.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-stone-200 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-slate-900">
                          {order.ticketNumber}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          {order.placedAt} • {order.status || 'New'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {order.items
                          .map((i) => `${i.quantity}x ${i.name}`)
                          .join(', ')}
                      </p>
                      <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5">
                        <span className="text-sm font-bold text-amber-700">
                          {formatAUD(order.total)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleReorder(order)}
                          className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-stone-200"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reorder</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
