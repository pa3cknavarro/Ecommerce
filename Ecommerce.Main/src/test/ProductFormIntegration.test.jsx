import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EntityManager from '../../components/admin/EntityManager'
import { SECTIONS } from '../../components/admin/sections'
import { ecommerceApi } from '../api'

const categoryId = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
const productId = '10000000-0000-0000-0000-000000000001'
const unitId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const secondUnitId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
const provinceId = 'dddddddd-dddd-dddd-dddd-dddddddddddd'
const secondProvinceId = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'

const productSection = SECTIONS.flatMap((group) => group.items)
  .find((item) => item.key === 'products')
const categorySection = SECTIONS.flatMap((group) => group.items)
  .find((item) => item.key === 'categories')
const adminUsername = 'admin-test'

function mockAdminLists(products = [], categories = [{ categoryId, categoryName: 'Food' }]) {
  vi.spyOn(ecommerceApi.admin, 'list').mockImplementation(async (entity) => ({
    items: {
      Product: products,
      Category: categories,
      UnitOfMeasure: [
        { id: unitId, uom: 'Bag' },
        { id: secondUnitId, uom: 'Piece' },
      ],
      Province: [
        { provinceId, provinceName: 'North' },
        { provinceId: secondProvinceId, provinceName: 'South' },
      ],
    }[entity] || [],
    totalCount: 0,
    page: 1,
    pageSize: 200,
    totalPages: 0,
  }))
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})

describe('integrated product form', () => {
  it('creates a product with multiple prices and areas in one submission', async () => {
    mockAdminLists()
    const saveProduct = vi.spyOn(ecommerceApi.admin, 'saveProduct').mockResolvedValue({})
    render(<EntityManager section={productSection} userRole="Admin" username={adminUsername} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Add' }))
    await screen.findByRole('option', { name: 'Food' })
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'New Product' } })
    fireEvent.change(screen.getByLabelText(/^Category/), { target: { value: categoryId } })
    fireEvent.click(screen.getByRole('button', { name: 'Add Unit Price' }))
    fireEvent.change(screen.getByLabelText(/^Unit of Measure/), { target: { value: unitId } })
    fireEvent.change(screen.getByLabelText(/^Price/), { target: { value: '19.95' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add Area' }))
    fireEvent.change(screen.getByLabelText(/^Area/), { target: { value: provinceId } })

    fireEvent.click(screen.getByRole('button', { name: 'Add Unit Price' }))
    fireEvent.change(screen.getAllByLabelText(/^Unit of Measure/)[1], { target: { value: secondUnitId } })
    fireEvent.change(screen.getAllByLabelText(/^Price/)[1], { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add Area' }))
    fireEvent.change(screen.getAllByLabelText(/^Area/)[1], { target: { value: secondProvinceId } })

    fireEvent.click(screen.getByRole('button', { name: 'Save Product' }))

    await waitFor(() => expect(saveProduct).toHaveBeenCalledTimes(1))
    expect(saveProduct).toHaveBeenCalledWith(null, expect.objectContaining({
      productName: 'New Product',
      categoryId,
      createdBy: adminUsername,
      unitPrices: [
        { uomId: unitId, price: 19.95 },
        { uomId: secondUnitId, price: 5 },
      ],
      areasAvailable: [
        { provinceId, isAvailable: true },
        { provinceId: secondProvinceId, isAvailable: true },
      ],
    }))
  })

  it('blocks duplicate unit and area assignments with inline errors', async () => {
    mockAdminLists()
    const saveProduct = vi.spyOn(ecommerceApi.admin, 'saveProduct').mockResolvedValue({})
    render(<EntityManager section={productSection} userRole="Admin" username={adminUsername} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Add' }))
    await screen.findByRole('option', { name: 'Food' })
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'New Product' } })
    fireEvent.change(screen.getByLabelText(/^Category/), { target: { value: categoryId } })
    fireEvent.click(screen.getByRole('button', { name: 'Add Unit Price' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Unit Price' }))
    fireEvent.change(screen.getAllByLabelText(/^Unit of Measure/)[0], { target: { value: unitId } })
    fireEvent.change(screen.getAllByLabelText(/^Unit of Measure/)[1], { target: { value: unitId } })
    fireEvent.change(screen.getAllByLabelText(/^Price/)[0], { target: { value: '1' } })
    fireEvent.change(screen.getAllByLabelText(/^Price/)[1], { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add Area' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Area' }))
    fireEvent.change(screen.getAllByLabelText(/^Area/)[0], { target: { value: provinceId } })
    fireEvent.change(screen.getAllByLabelText(/^Area/)[1], { target: { value: provinceId } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Product' }))

    expect(await screen.findByText('This unit of measure selection is duplicated.')).toBeInTheDocument()
    expect(screen.getByText('This area selection is duplicated.')).toBeInTheDocument()
    expect(saveProduct).not.toHaveBeenCalled()
  })

  it('loads existing children and submits edits, additions, and removals together', async () => {
    mockAdminLists([{ productId, productName: 'Existing Product', categoryId, inStock: true }])
    vi.spyOn(ecommerceApi.admin, 'getProductForEdit').mockResolvedValue({
      productId,
      productName: 'Existing Product',
      productDescription: '',
      categoryId,
      productImageUrl: '',
      inStock: true,
      unitPrices: [{ unitPriceId: 'price-1', uomId: unitId, price: 8 }],
      areasAvailable: [{ areaAvailableId: 'area-1', provinceId, isAvailable: true }],
    })
    const saveProduct = vi.spyOn(ecommerceApi.admin, 'saveProduct').mockResolvedValue({})
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<EntityManager section={productSection} userRole="Admin" username={adminUsername} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Edit Products record' }))
    await screen.findByRole('option', { name: 'Food' })
    fireEvent.change(await screen.findByLabelText(/^Price/), { target: { value: '12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Remove area availability record' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Area' }))
    fireEvent.change(screen.getByLabelText(/^Area/), { target: { value: secondProvinceId } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Product' }))

    await waitFor(() => expect(saveProduct).toHaveBeenCalledTimes(1))
    expect(saveProduct).toHaveBeenCalledWith(productId, expect.objectContaining({
      unitPrices: [{ unitPriceId: 'price-1', uomId: unitId, price: 12 }],
      areasAvailable: [{ provinceId: secondProvinceId, isAvailable: true }],
      modifiedBy: adminUsername,
    }))
  })

  describe('admin record audit fields', () => {
    it('sends the signed-in username when creating and editing a regular record', async () => {
      mockAdminLists()
      const create = vi.spyOn(ecommerceApi.admin, 'create').mockResolvedValue({})
      render(<EntityManager section={categorySection} userRole="Admin" username={adminUsername} />)

      fireEvent.click(await screen.findByRole('button', { name: 'Add' }))
      fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'New Category' } })
      fireEvent.click(screen.getByRole('button', { name: 'Create' }))

      await waitFor(() => expect(create).toHaveBeenCalledWith(
        'Category',
        expect.objectContaining({ categoryName: 'New Category', createdBy: adminUsername }),
      ))
    })

    it('sends the signed-in username when editing a regular record', async () => {
      mockAdminLists([], [{ categoryId, categoryName: 'Existing Category' }])
      const update = vi.spyOn(ecommerceApi.admin, 'update').mockResolvedValue({})
      render(<EntityManager section={categorySection} userRole="Admin" username={adminUsername} />)

      fireEvent.click(await screen.findByRole('button', { name: 'Edit Categories record' }))
      fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Updated Category' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save' }))

      await waitFor(() => expect(update).toHaveBeenCalledWith(
        'Category',
        expect.objectContaining({ categoryId }),
        expect.objectContaining({ categoryName: 'Updated Category', modifiedBy: adminUsername }),
      ))
    })
  })

  it('keeps child collections out of the admin navigation', () => {
    const itemKeys = SECTIONS.flatMap((group) => group.items.map((item) => item.key))
    expect(itemKeys).not.toContain('unitPrices')
    expect(itemKeys).not.toContain('availability')
    expect(productSection.nestedCollections.map((collection) => collection.key))
      .toEqual(['unitPrices', 'areasAvailable'])
  })
})
