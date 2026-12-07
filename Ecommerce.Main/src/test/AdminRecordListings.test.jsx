import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import EntityManager from '../../components/admin/EntityManager'
import { SECTIONS } from '../../components/admin/sections'
import { ecommerceApi } from '../api'

const customerId = 'customer-id-internal'
const productId = 'product-id-internal'
const provinceId = 'province-id-internal'
const cityId = 'city-id-internal'
const barangayId = 'barangay-id-internal'

const records = {
  Customer: [{
    customerId,
    companyName: 'Northwind Foods',
    customerClassId: 'class-id-internal',
    className: 'Retail',
    contactPerson: 'A. Customer',
    emailAddress: 'customer@example.test',
    contactNumber: '123',
  }],
  Product: [{
    productId,
    productName: 'Whole Grain',
    categoryId: 'category-id-internal',
    categoryName: 'Feed',
    inStock: true,
  }],
  City: [{
    provinceId,
    cityId,
    cityName: 'Cebu City',
    provinceName: 'Cebu',
    zipCode: '6000',
  }],
  Barangay: [{
    provinceId,
    cityId,
    barangayId,
    barangayName: 'Lahug',
    provinceName: 'Cebu',
    cityName: 'Cebu City',
  }],
}

const sectionFor = (key) => SECTIONS.flatMap((group) => group.items).find((item) => item.key === key)

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('admin record listings', () => {
  it('shows names instead of customer, product, province, and city identifiers', async () => {
    vi.spyOn(ecommerceApi.admin, 'list').mockImplementation(async (entity) => ({
      items: records[entity] || [],
      totalCount: records[entity]?.length || 0,
      page: 1,
      pageSize: 200,
      totalPages: 1,
    }))

    const cases = [
      { key: 'customers', title: 'Customers', shown: ['Northwind Foods', 'Retail'], hidden: [customerId, 'class-id-internal'], columns: ['Name', 'Class Name'] },
      { key: 'products', title: 'Products', shown: ['Whole Grain', 'Feed'], hidden: [productId, 'category-id-internal'], columns: ['Name', 'Category Name'] },
      { key: 'cities', title: 'Cities', shown: ['Cebu City', 'Cebu'], hidden: [provinceId], columns: ['Name', 'Province Name'] },
      { key: 'barangays', title: 'Barangays', shown: ['Lahug', 'Cebu City', 'Cebu'], hidden: [provinceId, cityId], columns: ['Barangay', 'Province Name', 'City Name'] },
    ]

    for (const testCase of cases) {
      const { unmount } = render(<EntityManager section={sectionFor(testCase.key)} userRole="Admin" />)
      const table = await screen.findByRole('region', { name: `${testCase.title} records` })

      for (const value of testCase.shown)
        expect(within(table).getByText(value)).toBeInTheDocument()
      for (const column of testCase.columns)
        expect(within(table).getByRole('columnheader', { name: column })).toBeInTheDocument()
      for (const id of testCase.hidden)
        expect(within(table).queryByText(id)).not.toBeInTheDocument()

      unmount()
    }
  })
})
