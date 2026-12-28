/**
 * ============================================================================
 * SECTION: CENTRALIZED REAL PHOTOGRAPHY IMAGE REGISTRY
 * FILE:    src/data/imageCatalog.ts
 * PURPOSE: Unique, verified commercial food & grocery photography URLs for
 *          all 12 categories, 4 collections, 2 promo banners, and 38 products.
 *          Zero duplicate URLs across entities; zero cartoon/SVG fallbacks.
 * EDIT:    Update any individual HTTPS image URL by its stable ID/slug below.
 * ============================================================================
 */
import type { Category } from '../types';

/** Neutral farm-market fallback photo (used only if an external image fails to load). */
export const REALISTIC_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=800&q=85';

/** 12 Unique Category Photography URLs (never reused as product photos). */
export const CATEGORY_IMAGE_MAP: Partial<Record<Category, string>> = {
  'Fruits': 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=85',
  'Vegetables': 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=85',
  'Milk & Dairy': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/DairyProductsGermany.jpg/960px-DairyProductsGermany.jpg',
  'Organic Grains & Pulses': 'https://upload.wikimedia.org/wikipedia/commons/e/e7/Various_legumes.jpg',
  'Dry Fruits & Nuts': 'https://upload.wikimedia.org/wikipedia/commons/b/b2/DriedfruitS.jpg',
  'Organic Oils': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Oliven_V1.jpg/960px-Oliven_V1.jpg',
  'Honey & Natural Sweeteners': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Manuka_honey_in_a_bowl.jpg/960px-Manuka_honey_in_a_bowl.jpg',
  'Spices & Masalas': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Spices1.jpg/960px-Spices1.jpg',
  'Healthy Breakfast': 'https://upload.wikimedia.org/wikipedia/commons/9/94/Granola%2C_yogurt%2C_fruit._%2816696981528%29.jpg',
  'Organic Snacks': 'https://upload.wikimedia.org/wikipedia/commons/4/40/Leblebi.jpg',
  'Beverages': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Orange_juice_1.jpg/960px-Orange_juice_1.jpg',
  'Natural & Daily Essentials': 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=85',
};

/** 4 Unique Farm-Fresh Collection Banner Photos. */
export const COLLECTION_IMAGE_MAP: Record<string, string> = {
  'col-morning': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=85',
  'col-pantry': 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=85',
  'col-immunity': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Hibiscus_Delight_tisane.jpg/960px-Hibiscus_Delight_tisane.jpg',
  'col-family': 'https://upload.wikimedia.org/wikipedia/commons/e/ea/Farmers_and_Artisans_Market_at_Farmington_-_Michigan.jpg',
};

/** 2 Unique Split Promotional Banner Photos. */
export const PROMO_IMAGE_MAP: Record<'offers' | 'milk', string> = {
  'offers': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/Mixed_nuts_small_white1.jpg/960px-Mixed_nuts_small_white1.jpg',
  'milk': 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=800&q=85',
};

/** 38 Unique Product Photography URLs keyed by stable product ID (p1–p38). */
export const PRODUCT_IMAGE_MAP: Record<string, string> = {
  'p1': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Tomato_je.jpg/960px-Tomato_je.jpg',
  'p2': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/1684Cuisine_food_of_Bulacan_35.jpg/960px-1684Cuisine_food_of_Bulacan_35.jpg',
  'p3': 'https://images.unsplash.com/photo-1569870499705-504209102861?auto=format&fit=crop&w=800&q=85',
  'p4': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Pomegranate_Juice_%282019%29.jpg/960px-Pomegranate_Juice_%282019%29.jpg',
  'p5': 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=85',
  'p6': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Butterschmalz-2.jpg/960px-Butterschmalz-2.jpg',
  'p7': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Runny_hunny.jpg/960px-Runny_hunny.jpg',
  'p8': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Vegetable-Carrot-Bundle-wStalks.jpg/960px-Vegetable-Carrot-Bundle-wStalks.jpg',
  'p9': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/97/Ocimum_basilicum_8zz.jpg/960px-Ocimum_basilicum_8zz.jpg',
  'p10': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Spiced_nuts.jpg/960px-Spiced_nuts.jpg',
  'p11': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Kiwi_Smoothie.jpg/960px-Kiwi_Smoothie.jpg',
  'p12': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/Ripe%2C_ripening%2C_and_green_blackberries.jpg/960px-Ripe%2C_ripening%2C_and_green_blackberries.jpg',
  'p13': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=85',
  'p14': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Mangoes_in_Bangalore_%282025%29_19.jpg/960px-Mangoes_in_Bangalore_%282025%29_19.jpg',
  'p15': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/Oranges_-_whole-halved-segment.jpg/960px-Oranges_-_whole-halved-segment.jpg',
  'p16': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/Broccoli_and_cross_section_edit.jpg/960px-Broccoli_and_cross_section_edit.jpg',
  'p17': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Red_onions_11.jpg/960px-Red_onions_11.jpg',
  'p18': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Patates.jpg/960px-Patates.jpg',
  'p19': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Curd_in_a_traditional_Manipuri_earthen_pot.JPG/960px-Curd_in_a_traditional_Manipuri_earthen_pot.JPG',
  'p20': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/36/Panir_Paneer_Indian_cheese_fresh.jpg/960px-Panir_Paneer_Indian_cheese_fresh.jpg',
  'p21': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/2014_uncooked_Thai_jasmine_rice.jpg/960px-2014_uncooked_Thai_jasmine_rice.jpg',
  'p22': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/3_types_of_lentil.png/960px-3_types_of_lentil.png',
  'p23': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Atta_flour.jpg/960px-Atta_flour.jpg',
  'p24': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Almonds_-_in_shell%2C_shell_cracked_open%2C_shelled%2C_blanched.jpg/960px-Almonds_-_in_shell%2C_shell_cracked_open%2C_shelled%2C_blanched.jpg',
  'p25': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/%C5%9Awie%C5%BCy_daktyle_odmiany_MEDJOOL.jpg/960px-%C5%9Awie%C5%BCy_daktyle_odmiany_MEDJOOL.jpg',
  'p26': 'https://upload.wikimedia.org/wikipedia/commons/f/f3/Coconut_and_oil.jpg',
  'p27': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Olive_oil_from_Oneglia.jpg/960px-Olive_oil_from_Oneglia.jpg',
  'p28': 'https://upload.wikimedia.org/wikipedia/commons/f/f7/Honey_comb.jpg',
  'p29': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Sa-indian-gud.jpg/960px-Sa-indian-gud.jpg',
  'p30': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Another_photo_for_Waigaon_Turmeric_in_powder_form.jpg/960px-Another_photo_for_Waigaon_Turmeric_in_powder_form.jpg',
  'p31': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/58/Garammasalaphoto.jpg/960px-Garammasalaphoto.jpg',
  'p32': 'https://upload.wikimedia.org/wikipedia/commons/9/97/Rolled_oats.jpg',
  'p33': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Sourdough_Bread_Loaf.jpg/960px-Sourdough_Bread_Loaf.jpg',
  'p34': 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=800&q=85',
  'p35': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/Young_Coconut_Drink.jpg/960px-Young_Coconut_Drink.jpg',
  'p36': 'https://upload.wikimedia.org/wikipedia/commons/3/36/Green_tea_3_appearances.jpg',
  'p37': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Handmade_soap_cropped_and_simplified.jpg/960px-Handmade_soap_cropped_and_simplified.jpg',
  'p38': 'https://upload.wikimedia.org/wikipedia/commons/6/63/1_liter_amber_trigger_spray_bottle.jpg',
};

/** Resolve the unique real photograph for a product (farmer-uploaded imageUrl always wins). */
export function getProductImage(product: {
  id?: string;
  imageUrl?: string;
  visualKey?: string;
}): string {
  if (product.imageUrl && product.imageUrl.trim()) {
    return product.imageUrl.trim();
  }
  if (product.id && PRODUCT_IMAGE_MAP[product.id]) {
    return PRODUCT_IMAGE_MAP[product.id];
  }
  return REALISTIC_FALLBACK_IMAGE;
}

/** Resolve the unique real photograph for a storefront category card. */
export function getCategoryImage(categoryId: Category): string {
  return CATEGORY_IMAGE_MAP[categoryId] ?? REALISTIC_FALLBACK_IMAGE;
}

/** Resolve the unique real photograph for a curated collection card. */
export function getCollectionImage(collectionId: string): string {
  return COLLECTION_IMAGE_MAP[collectionId] ?? REALISTIC_FALLBACK_IMAGE;
}
