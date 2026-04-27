import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const categoryName = searchParams.get("category");

    let sql = `
      SELECT 
        pl.id, 
        pl.price, 
        pl.is_available, 
        pl.vendor_id, 
        pl.product_id,
        p.name as product_name, 
        p.unit as product_unit,
        c.name as category_name,
        v.business_name, 
        v.stall_number, 
        v.contact_number,
        m.name as market_name, 
        m.barangay as market_barangay
      FROM price_listings pl
      INNER JOIN products p ON pl.product_id = p.id
      INNER JOIN categories c ON p.category_id = c.id
      LEFT JOIN vendors v ON pl.vendor_id = v.id
      LEFT JOIN markets m ON v.market_id = m.id
      WHERE pl.is_available = 1
    `;

    const params: any[] = [];

    if (categoryName) {
      sql += ` AND c.name = ?`;
      params.push(categoryName);
    }

    sql += ` ORDER BY pl.price ASC`;

    const [rows]: any = await db.execute(sql, params);

    // Transform flat SQL results to nested structure
    const listings = rows.map((row: any) => ({
      id: row.id,
      price: row.price,
      is_available: !!row.is_available,
      vendor_id: row.vendor_id,
      product_id: row.product_id,
      products: {
        name: row.product_name,
        unit: row.product_unit,
        categories: {
          name: row.category_name
        }
      },
      vendors: {
        business_name: row.business_name,
        stall_number: row.stall_number,
        contact_number: row.contact_number
      },
      markets: {
        name: row.market_name,
        barangay: row.market_barangay
      }
    }));

    return NextResponse.json(listings);
  } catch (error: any) {
    console.error("Database Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
