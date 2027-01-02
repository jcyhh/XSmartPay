# Flutter 持卡人证件上传对接

复用现有 `uploadImage` 消息和 `uploadImageUrl:` 成功回调。仅 KYC 请求增加 `uploadType`。H5 已发送该字段，Flutter 需要在原生上传请求中转发。

## H5 发给 Flutter

```json
{"type":"uploadImage","token":"<token>","uploadType":"kyc"}
```

`type` 仍用于分发桥接消息。普通图片没有 `uploadType`，维持原有逻辑。

## Flutter 上传

当 `uploadType == "kyc"` 时，选择 JPG、JPEG 或 PNG 图片，文件名保留对应后缀，文件大小上限为 2,097,152 字节。请在上传前校验，超限时提示用户重新选择。

向原来的 `POST /api/uploads` 发送 multipart/form-data，沿用登录及语言请求头。文件字段仍为 `upload`，在同一个表单内加文本字段 `type`，值固定为小写 `kyc`。不要把 `uploadType` 直接作为 HTTP 字段名。

在现有 Dart 表单参数中添加以下判断，示例中的 message 为解析后的 JSBridge 消息，fields 为 multipart 文本字段。

```dart
if (message['uploadType'] == 'kyc') {
  fields['type'] = 'kyc';
}
```

## Flutter 回调

每次选图只回调一次，沿用 `window.receiveMessageFromFlutter`。H5 等待 60 秒，超时后清理监听。不要记录 token 或证件地址。

| 结果 | 回调字符串 |
| --- | --- |
| 成功 | `uploadImageUrl:` 后紧接接口原样返回的完整 `url` |
| 用户取消 | `uploadImageUrl:`，冒号后留空 |
| KYC 上传失败 | `uploadImageError:kyc` |

拼接 JavaScript 代码时用 Dart 的 `jsonEncode` 转义整个回调字符串。Flutter 无需提交持卡人表单。H5 用返回的地址预览，并在提交时以 JSON 字符串字段 `front_file` 原样传给后端，最长 255 字符。

## 联调验收

1. 在新增和修改页面分别选择证件，检查原生上传请求中有 `upload` 和 `type=kyc`，只上传一次。
2. 确认预览正常，保存时 `front_file` 与上传返回地址一致。已有证件未更换时不传该字段。
3. 取消、超限和失败后可重新选择，失败的图片不会被提交。
4. 普通头像、收款码等上传请求不附加 `type=kyc`。

旧宿主可能忽略新增的 `uploadType`，H5 无法确认原生请求是否带上了该字段。发布前须用支持该字段的宿主验证。
