import { apiGet, apiPost } from '@/utils/request'

interface NftBindingConfig {
    mall_bind_amount_min: number | string
    mall_bind_amount_max: number | string
}

export interface MallBindingCard {
    id: number
    product_id: number
    product_name: string
    card_number: string
}

export const apiNftCards = async () => await apiGet('/api/node/cards')
export const apiBuyNft = async (params: { node_id: number }) => await apiPost('/api/node/buy', params)
export const apiNftOrders = async (params: { page_no: number; page_size: number; is_bind?: number }) => await apiGet('/api/node', params)
export const apiNftShops = async (params: { page_no: number; page_size: number }) => await apiGet('/api/shop', params)
export const apiMallBindingCards = async () => await apiGet('/api/shop/cards') as unknown as { cards: MallBindingCard[] }
export const apiNftBindingConfig = async () => await apiGet('/api/shop/config') as unknown as NftBindingConfig
export const apiNftBindings = async (params: { page_no: number; page_size: number }) => await apiGet('/api/shop/bindings', params)
/** @deprecated 仅供已废弃的旧权益页备份使用。 */
export const apiBindNftShop = async (params: { shop_id: number; node_order_id: number }) => await apiPost('/api/shop/bind', params)
export const apiBindCountry = async (params: { shop_id: number; node_order_id: number; card_id: number; amount: number; pay_password: string }) => await apiPost('/api/shop/bind', params)
