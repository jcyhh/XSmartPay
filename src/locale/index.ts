import { createI18n } from 'vue-i18n'
import { getLang } from '../config/storage';

import enCommon from './common/en.json';
import koCommon from './common/ko.json';
import jaCommon from './common/ja.json';
import hkCommon from './common/hk.json';
import zhCommon from './common/zh.json';
import idCommon from './common/id.json';
import esCommon from './common/es.json';
import trCommon from './common/tr.json';
import viCommon from './common/vi.json';
import thCommon from './common/th.json';
import ruCommon from './common/ru.json';
import frCommon from './common/fr.json';
import maCommon from './common/ma.json';
import hiCommon from './common/hi.json';

import en from './modules/en.json';
import ko from './modules/ko.json';
import ja from './modules/ja.json';
import hk from './modules/hk.json';
import zh from './modules/zh.json';
import id from './modules/id.json';
import es from './modules/es.json';
import tr from './modules/tr.json';
import vi from './modules/vi.json';
import th from './modules/th.json';
import ru from './modules/ru.json';
import fr from './modules/fr.json';
import ma from './modules/ma.json';
import hi from './modules/hi.json';
import googleAuth from './googleAuth';
import benefit from './benefit';
import shopStaking from './shopStaking';
import home from './home';

const messages = {
    en: {...en, ...enCommon, ...googleAuth.en, ...benefit.en, ...shopStaking.en, ...home.en},
    ko: {...ko, ...koCommon, ...googleAuth.ko, ...benefit.ko, ...shopStaking.ko, ...home.ko},
    ja: {...ja, ...jaCommon, ...googleAuth.ja, ...benefit.ja, ...shopStaking.ja, ...home.ja},
    hk: {...hk, ...hkCommon, ...googleAuth.hk, ...benefit.hk, ...shopStaking.hk, ...home.hk},
    zh: {...zh, ...zhCommon, ...googleAuth.zh, ...benefit.zh, ...shopStaking.zh, ...home.zh},
    id: {...id, ...idCommon, ...googleAuth.id, ...benefit.id, ...shopStaking.id, ...home.id},
    es: {...es, ...esCommon, ...googleAuth.es, ...benefit.es, ...shopStaking.es, ...home.es},
    tr: {...tr, ...trCommon, ...googleAuth.tr, ...benefit.tr, ...shopStaking.tr, ...home.tr},
    vi: {...vi, ...viCommon, ...googleAuth.vi, ...benefit.vi, ...shopStaking.vi, ...home.vi},
    th: {...th, ...thCommon, ...googleAuth.th, ...benefit.th, ...shopStaking.th, ...home.th},
    ru: {...ru, ...ruCommon, ...googleAuth.ru, ...benefit.ru, ...shopStaking.ru, ...home.ru},
    fr: {...fr, ...frCommon, ...googleAuth.fr, ...benefit.fr, ...shopStaking.fr, ...home.fr},
    ma: {...ma, ...maCommon, ...googleAuth.ma, ...benefit.ma, ...shopStaking.ma, ...home.ma},
    hi: {...hi, ...hiCommon, ...googleAuth.hi, ...benefit.hi, ...shopStaking.hi, ...home.hi}
}


/**
 * name => 名称
 * lang => 前端使用的多语言值
 * value => 请求头传给后端的值
 */
export const langs = [
    { name: 'English', lang: 'en', value: 'en' }, // 英语
    // { name:'french', lang: 'fr', value:'fr'},// 法语
    { name: '한국어', lang: 'ko', value: 'ko' }, // 韩语
    { name: '日本語', lang: 'ja', value: 'ja' }, // 日语
    { name: 'Русский', lang: 'ru', value: 'ru' }, // 俄语
    { name: 'हिन्दी', lang: 'hi', value: 'hi' }, // 印地语
    { name:'malaysia', lang: 'ma', value:'ms'},// 马来语
    // { name: 'Español', lang: 'es', value: 'es' }, // 西班牙语
    { name: 'Indonesian', lang: 'id', value: 'id' }, // 印尼语
    // { name: 'Türkçe', lang: 'tr', value: 'tr' }, // 土耳其语
    { name: 'Tiếng Việt', lang: 'vi', value: 'vi' }, // 越南
    // { name: 'ภาษาไทย', lang: 'th', value: 'th' } // 泰国
    { name: '繁体中文', lang: 'hk', value: 'zh-Hant' }, // 繁体中文
    { name: '简体中文', lang: 'zh', value: 'zh-Hans' }, // 简体中文
]

// 获取当前请求头要传的值
export function getHeaderLang(): string {
    let lang = getLang()
    const langInfo = langs.find( item => item.lang == lang )!
    return langInfo.value
}

export const i18n = createI18n({
    legacy: false,
    locale: getLang(),
    missingWarn: false,
    fallbackWarn: false,
    messages
})

export const t = i18n.global.t
