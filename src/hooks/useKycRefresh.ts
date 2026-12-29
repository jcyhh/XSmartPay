import { onMounted, onUnmounted, ref } from 'vue'

// Schedule the next read only after the previous one settles.
export function useKycRefresh(read: () => Promise<boolean>) {
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    let busy = false
    let queued = false
    const failed = ref(false)

    const refresh = async () => {
        clearTimeout(timer)
        if (stopped || document.hidden) return
        // A route change or IDV return can arrive while the previous read is in flight.
        if (busy) {
            queued = true
            return
        }
        busy = true
        failed.value = false
        try {
            const pending = await read()
            if (pending && !stopped && !document.hidden) timer = setTimeout(refresh, 4000)
        } catch {
            failed.value = true
        } finally {
            busy = false
            if (queued) {
                queued = false
                void refresh()
            }
        }
    }
    const onPageShow = (event: PageTransitionEvent) => {
        if (event.persisted) void refresh()
    }
    onMounted(() => {
        document.addEventListener('visibilitychange', refresh)
        window.addEventListener('pageshow', onPageShow)
        refresh()
    })
    onUnmounted(() => {
        stopped = true
        clearTimeout(timer)
        document.removeEventListener('visibilitychange', refresh)
        window.removeEventListener('pageshow', onPageShow)
    })
    return { refresh, failed }
}
