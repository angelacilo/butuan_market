'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'

// ── Listings ──────────────────────────────────────────────────────────

export async function addListing(formData: {
  vendor_id: string
  market_id: string
  product_id?: string
  custom_product_name?: string
  custom_category_id?: string
  unit?: string
  image_url?: string
  stock_quantity?: number
  price: number
  is_available: boolean
}) {
  try {
    let finalProductId = formData.product_id

    // 1. If custom product name is provided (New Product), insert to master catalog first
    if (formData.custom_product_name) {
       const [result]: any = await db.execute(
         'INSERT INTO products (name, category_id, unit, image_url) VALUES (?, ?, ?, ?)',
         [formData.custom_product_name, formData.custom_category_id || null, formData.unit || 'piece', formData.image_url || null]
       )
       finalProductId = result.insertId
    }

    if (!finalProductId) {
       return { error: 'A product ID is required.' }
    }

    // 2. Insert specific price listing for the vendor
    await db.execute(
      `INSERT INTO price_listings 
      (vendor_id, market_id, product_id, price, is_available, last_updated, stock_quantity) 
      VALUES (?, ?, ?, ?, ?, NOW(), ?)`,
      [formData.vendor_id, formData.market_id, finalProductId, formData.price, formData.is_available ? 1 : 0, formData.stock_quantity || 0]
    )

    revalidatePath('/vendor/products')
    revalidatePath('/vendor/dashboard')
    revalidatePath(`/stalls/${formData.vendor_id}`)
    revalidatePath(`/markets/${formData.market_id}`)
    return { success: true }
  } catch (e: any) {
    return { error: e.message || 'An unexpected error occurred during insert.' }
  }
}

export async function updateProductImage(productId: string, imageUrl: string) {
  try {
    await db.execute('UPDATE products SET image_url = ? WHERE id = ?', [imageUrl, productId])
    revalidatePath('/vendor/products')
    return { success: true }
  } catch (e: any) {
    return { error: e.message || 'Unexpected error updating product image.' }
  }
}

export async function deleteListing(listingId: string) {
  try {
    // Delete related price history first
    await db.execute('DELETE FROM price_history WHERE listing_id = ?', [listingId])
    await db.execute('DELETE FROM price_listings WHERE id = ?', [listingId])

    revalidatePath('/vendor/products')
    revalidatePath('/vendor/dashboard')
    return { success: true }
  } catch (e: any) {
    return { error: e.message }
  }
}

export async function updateListingPrice(listingId: string, newPrice: number) {
  try {
    await db.execute('UPDATE price_listings SET price = ?, last_updated = NOW() WHERE id = ?', [newPrice, listingId])
    
    // Insert into price history
    await db.execute('INSERT INTO price_history (listing_id, price, recorded_at) VALUES (?, ?, NOW())', [listingId, newPrice])

    revalidatePath('/vendor/products')
    revalidatePath('/vendor/prices')
    return { success: true }
  } catch (e: any) {
    return { error: e.message }
  }
}

export async function toggleAvailability(listingId: string, isAvailable: boolean) {
  try {
    await db.execute('UPDATE price_listings SET is_available = ?, last_updated = NOW() WHERE id = ?', [isAvailable ? 1 : 0, listingId])
    revalidatePath('/vendor/products')
    return { success: true }
  } catch (e: any) {
    return { error: e.message }
  }
}

export async function updateListing(
  listingId: string,
  data: {
    price: number
    is_available: boolean
    stock_quantity: number
    product_id: string
    name?: string
    category_id?: string
    unit?: string
    image_url?: string
  }
) {
  try {
    // 1. Update master product info if provided
    if (data.name || data.category_id || data.unit || data.image_url) {
      const fields: string[] = []
      const params: any[] = []
      if (data.name) { fields.push('name = ?'); params.push(data.name) }
      if (data.category_id) { fields.push('category_id = ?'); params.push(data.category_id) }
      if (data.unit) { fields.push('unit = ?'); params.push(data.unit) }
      if (data.image_url) { fields.push('image_url = ?'); params.push(data.image_url) }
      params.push(data.product_id)

      await db.execute(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, params)
    }

    const [currentRows]: any = await db.execute('SELECT price FROM price_listings WHERE id = ?', [listingId])
    const currentListing = currentRows[0]

    // 2. Update the listing itself
    await db.execute(
      'UPDATE price_listings SET price = ?, is_available = ?, stock_quantity = ?, last_updated = NOW() WHERE id = ?',
      [data.price, data.is_available ? 1 : 0, data.stock_quantity, listingId]
    )

    // If price changed, record in history
    if (currentListing && Number(currentListing.price) !== Number(data.price)) {
      await db.execute('INSERT INTO price_history (listing_id, price, recorded_at) VALUES (?, ?, NOW())', [listingId, data.price])
    }

    revalidatePath('/vendor/products')
    revalidatePath('/vendor/prices')
    revalidatePath('/vendor/dashboard')
    revalidatePath('/stalls', 'layout')
    return { success: true }
  } catch (e: any) {
    return { error: e.message || 'Failed to update listing.' }
  }
}

export async function bulkUpdatePrices(
  updates: { listingId: string; newPrice: number }[]
): Promise<{ success: boolean; failed: string[] }> {
  const failed: string[] = []

  for (const { listingId, newPrice } of updates) {
    try {
      await db.execute('UPDATE price_listings SET price = ?, last_updated = NOW() WHERE id = ?', [newPrice, listingId])
      await db.execute('INSERT INTO price_history (listing_id, price, recorded_at) VALUES (?, ?, NOW())', [listingId, newPrice])
    } catch (e) {
      failed.push(listingId)
    }
  }

  revalidatePath('/vendor/prices')
  revalidatePath('/vendor/dashboard')
  return { success: failed.length === 0, failed }
}

export async function markInquiryRead(inquiryId: string) {
  try {
    await db.execute('UPDATE inquiries SET is_read = 1 WHERE id = ?', [inquiryId])
    revalidatePath('/vendor/inquiries')
    revalidatePath('/vendor/dashboard')
    return { success: true }
  } catch (e: any) {
    return { error: e.message }
  }
}

export async function updateVendorProfile(
  vendorId: string,
  data: {
    business_name?: string
    owner_name?: string
    stall_number?: string
    contact_number?: string
    opening_time?: string
    closing_time?: string
    is_active?: boolean
  }
) {
  try {
    const fields: string[] = []
    const params: any[] = []
    if (data.business_name) { fields.push('business_name = ?'); params.push(data.business_name) }
    fields.push('owner_name = ?'); params.push(data.owner_name || null)
    fields.push('stall_number = ?'); params.push(data.stall_number || null)
    fields.push('contact_number = ?'); params.push(data.contact_number || null)
    fields.push('opening_time = ?'); params.push(data.opening_time || null)
    fields.push('closing_time = ?'); params.push(data.closing_time || null)
    if (data.is_active !== undefined) { fields.push('is_active = ?'); params.push(data.is_active ? 1 : 0) }
    params.push(vendorId)

    await db.execute(`UPDATE vendors SET ${fields.join(', ')} WHERE id = ?`, params)

    revalidatePath('/vendor/profile')
    revalidatePath('/vendor/dashboard')
    revalidatePath(`/stalls/${vendorId}`)
    revalidatePath('/stalls', 'layout')
    revalidatePath('/markets', 'layout')
    return { success: true }
  } catch (e: any) {
    return { error: e.message }
  }
}

export async function selfApproveVendor(vendorId: string) {
  try {
    await db.execute('UPDATE vendors SET is_approved = 1 WHERE id = ?', [vendorId])
    revalidatePath('/vendor/layout')
    revalidatePath('/vendor/dashboard')
    return { success: true }
  } catch (e: any) {
    return { error: e.message }
  }
}

export async function seedInitialCatalog() {
  try {
    // 1. Categories
    const categories = [
      ['Rice and Grains', 'Wheat'],
      ['Meat',          'Beef'],
      ['Seafood',       'Fish'],
      ['Vegetables',    'Leaf'],
      ['Fruits',        'Apple'],
      ['Dry Goods',     'Package'],
      ['Condiments',    'Droplets'],
      ['Others',        'MoreHorizontal'],
    ]

    for (const [name, icon] of categories) {
      await db.execute('INSERT INTO categories (name, icon) VALUES (?, ?) ON DUPLICATE KEY UPDATE icon = VALUES(icon)', [name, icon])
    }

    const [catRows]: any = await db.query('SELECT id, name FROM categories')
    const getCatId = (name: string) => catRows.find((c: any) => c.name === name)?.id

    // 2. Products
    const products = [
      ['Well-milled Rice', 'kg', getCatId('Rice and Grains')],
      ['Premium Rice',     'kg', getCatId('Rice and Grains')],
      ['Pork Liempo',      'kg', getCatId('Meat')],
      ['Whole Chicken',    'kg', getCatId('Meat')],
      ['Bangus (Medium)',  'kg', getCatId('Seafood')],
      ['Tilapia',          'kg', getCatId('Seafood')],
      ['Carrots',          'kg', getCatId('Vegetables')],
      ['Potato',           'kg', getCatId('Vegetables')],
      ['Mango (Ripe)',      'kg', getCatId('Fruits')],
    ]

    for (const [name, unit, catId] of products) {
      await db.execute('INSERT INTO products (name, unit, category_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE unit = VALUES(unit), category_id = VALUES(category_id)', [name, unit, catId])
    }

    revalidatePath('/vendor/products')
    return { success: true }
  } catch (e: any) {
    return { error: e.message }
  }
}
