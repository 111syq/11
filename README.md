# 集团并表管理平台可交付 Demo

这是一个可运行、可点击、带本地持久状态的 Next.js Demo。平台保留统一 App Shell，左侧工具栏不会因入口、门户、驾驶舱、工作台或业务模块跳转而消失。

## 启动

```bash
npm install
npm run db:reset
npm run dev
```

打开 `http://localhost:3000`。如果本机 3000 被占用，可使用 `npx next dev -p 3017`。

## 三入口

- `/`：集团、金控 / 国贸、下设金融机构三个入口
- `/portal/group`
- `/portal/holding`
- `/portal/institution`

## 五类经营驾驶舱

- `/cockpits/group-management`
- `/cockpits/holding-leadership`
- `/cockpits/holding-business`
- `/cockpits/institution-leadership`
- `/cockpits/institution-business`

驾驶舱仅做经营展示、分析、筛选和下钻；任务办理、整改、填报、审批、会计并表等动作在独立业务模块完成。

## 保留的业务模块

- `/workbench/group`
- `/workbench/holding`
- `/workbench/institution`
- `/tasks`
- `/risk/warnings`
- `/risk/remediation`
- `/capital`
- `/accounting/reconciliation`
- `/reports`
- `/validation`
- `/major-events`
- `/data`
- `/system`

## 验证

```bash
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```
