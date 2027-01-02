import { collectHolders, type Cardholder, type KycRequest, type KycResult } from "@/utils/cardholder"
import { apiGet, apiPost } from "@/utils/request";

export interface GoogleBindResponse {
    secret: string
}

export interface GoogleConfirmBindParams {
    email_code: string
    code: string
}

export const apiUserInfo = async () => await apiGet('/api/users/my')

export const apiUpdateUserInfo = async (params:any) => await apiPost('/api/users/my', params)

export const apiBindMall = async (params: { mobile: string }) => await apiPost('/api/users/my/bind_mall', params)

export const apiGoogleBind = async ():Promise<GoogleBindResponse> => {
    return await apiPost('/api/auth/google/bind') as unknown as GoogleBindResponse
}

export const apiGoogleConfirmBind = async (params:GoogleConfirmBindParams) => await apiPost('/api/auth/google/confirm_bind', params)

export const apiVersion = async (params:any) => await apiGet('/api/version', params)

export const apiCardholder = () => collectHolders(async (page_no, page_size) => {
    const result = await apiGet('/api/cardholder', { page_no, page_size }) as unknown as { cardholders: Cardholder[] }
    return result.cardholders ?? []
})

export const apiCardholderAdd = (params: KycRequest) =>
    apiPost('/api/cardholder', params) as unknown as Promise<KycResult>

export const apiCardholderInfo = (id: number) =>
    apiGet(`/api/cardholder/${id}`) as unknown as Promise<Cardholder | null>

export const apiCardholderUpdate = (params: KycRequest) =>
    apiPost('/api/cardholder/update', params) as unknown as Promise<Cardholder>

export const apiRecharge = async () => await apiGet('/api/users/my/recharge_address')

export const apiWithdrawConfig = async () => await apiGet('/api/withdraws/config')

export const apiTransferConfig = async () => await apiGet('/api/transfer/config')

export const apiWithdraw = async (params:any) => await apiPost('/api/withdraws', params)

export const apiTransfer = async (params:any) => await apiPost('/api/transfer', params)

export const apiCrossTransferConfig = async () => await apiGet('/api/cross_transfers/config')

export const apiCrossTransfer = async (params:any) => await apiPost('/api/cross_transfers', params)

export const apiHelpDetail = async (params:any) => await apiGet(`/api/help_center/${params}`)

export const apiLeves = async () => await apiGet('/api/config/finance_levels')

export const apiChat = async () => await apiGet('/api/chat/customer_service')
