import axios from 'axios'
import { delToken, getToken } from '../config/storage'
import { langKey, uploadApi, uploadFileName, timeOut, uploadTimeOut, addressKey } from '../config/http'
import { getHeaderLang } from '../locale'
import { closeToast, showLoadingToast } from 'vant';
import { router, routerPush } from '@/router'
import { getAddress, loginPath } from '@/dapp/config'
import { message } from './message';
import { useAppStore } from '@/store';

const service = axios.create({
    baseURL: import.meta.env.VITE_BASE_URL,
    timeout: timeOut
})

// 请求拦截器
service.interceptors.request.use(
    config => {
        if (config.data instanceof FormData) config.timeout = uploadTimeOut
        else config.headers['Content-Type'] = "application/json; charset=UTF-8"

        config.headers['Authorization'] = `Bearer ${getToken()}`
        if (addressKey) config.headers[addressKey] = getAddress()
        if (langKey) config.headers[langKey] = getHeaderLang()
        return config
    },
    error => Promise.reject(error)
)

// 响应拦截器
service.interceptors.response.use(
    response => response.data,
    error => {
        const code = error.response?.status || error.status
        const responseData = error.response?.data
        const errorMessage = typeof responseData === 'string' ? responseData : responseData?.message
        if (code == 401) {
            // 登录失效
            logout()
            return Promise.reject(new Error(errorMessage || 'Error'))
        } else {
            if(errorMessage === '请先绑定Google验证器' && !error.config?.url?.startsWith('/api/cross_transfers') && router.currentRoute.value.path !== '/googleAuthenticator'){
                routerPush('/googleAuthenticator')
            }
            if(responseData) message(errorMessage || responseData)
            return Promise.reject(new Error(errorMessage || 'Error'))
        }
    }
)

export const apiGet = (url: string, params: any = '') => service({ url, method: 'get', params })
export const apiPost = (url: string, data: any = {}) => service({ url, method: 'post', data })
export const apiDel = (url: string, data: any = {}) => service({ url, method: 'delete', data })
export const apiPut = (url: string, data: any = {}) => service({ url, method: 'put', data })

type UploadResult = { url: string, path?: string }

type UploadOptions = {
    uploadType?: 'kyc'
    accept?: string
    beforeUpload?: (file: File) => boolean
    signal?: AbortSignal
}

function pickFile(accept: string) {
    return new Promise<File>((resolve, reject) => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = accept
        const cancel = () => reject(new DOMException('未选择文件', 'AbortError'))
        input.oncancel = cancel
        input.onchange = () => {
            const file = input.files?.[0]
            if (file) resolve(file)
            else cancel()
        }
        input.click()
    })
}

function uploadFlutterImage(signal: AbortSignal, uploadType?: UploadOptions['uploadType']) {
    const host = window as Window & {
        Flutter?: { postMessage?: (message: string) => void }
        receiveMessageFromFlutter?: (message: string) => void
    }
    return new Promise<UploadResult>((resolve, reject) => {
        const { Flutter } = host
        if (!Flutter?.postMessage) {
            message('上传不可用！', 'fail')
            return reject(new Error('上传不可用！'))
        }

        const previous = host.receiveMessageFromFlutter
        function cleanup() {
            signal.removeEventListener('abort', cancel)
            if (host.receiveMessageFromFlutter === receive) host.receiveMessageFromFlutter = previous
        }
        function cancel() {
            cleanup()
            reject(signal.reason ?? new DOMException('上传已取消', 'AbortError'))
        }
        function receive(value: string) {
            if (uploadType === 'kyc' && value === 'uploadImageError:kyc') {
                cleanup()
                reject(new Error('证件上传失败'))
                return
            }
            if (typeof value !== 'string' || !value.startsWith('uploadImageUrl:')) {
                previous?.(value)
                return
            }
            const url = value.slice('uploadImageUrl:'.length).trim()
            if (!url) return cancel()
            cleanup()
            resolve({ url })
        }

        if (signal.aborted) return cancel()
        host.receiveMessageFromFlutter = receive
        signal.addEventListener('abort', cancel)
        try {
            Flutter.postMessage(JSON.stringify({ type: 'uploadImage', token: getToken(), uploadType }))
        } catch (error) {
            cleanup()
            reject(error)
        }
    })
}

export async function apiUpload(options: UploadOptions = {}): Promise<UploadResult> {
    const file = useAppStore().isH5 ? await pickFile(options.accept ?? 'image/*') : undefined
    if (options.signal?.aborted || (file && options.beforeUpload && !options.beforeUpload(file))) {
        throw new DOMException('上传已取消', 'AbortError')
    }
    const controller = new AbortController()
    const abort = () => controller.abort()
    options.signal?.addEventListener('abort', abort)
    const timeout = setTimeout(() => controller.abort(new Error('上传超时')), uploadTimeOut)
    showLoadingToast({ overlay: true, forbidClick: true, duration: 0, zIndex: 10000000000 })
    try {
        if (file) {
            const data = new FormData()
            data.set(uploadFileName, file, file.name)
            if (options.uploadType) data.set('type', options.uploadType)
            return await service.post<unknown, UploadResult>(uploadApi, data, { signal: controller.signal })
        }
        return await uploadFlutterImage(controller.signal, options.uploadType)
    } finally {
        clearTimeout(timeout)
        options.signal?.removeEventListener('abort', abort)
        closeToast()
    }
}

// 登录失效
export function logout() {
    delToken()
    const currentRoute = router.currentRoute.value
    if (currentRoute.path !== loginPath) routerPush(loginPath)
}
