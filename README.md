# 视障出行环境语义地图 - 模块五后端服务

本项目是**视障出行环境语义地图系统**的模块五后端服务，为前端（微信小程序）提供地图数据代理、采样点数据接收、空间查询等核心能力，支撑视障用户的无障碍导航需求。

---

## 📋 功能概述

模块五后端包含以下核心子模块：

| 子模块 | 功能描述 | 对应路由 |
|--------|---------|---------|
| **5.1 Overpass Proxy** | 代理查询 OpenStreetMap 行人相关数据，并进行 GeoJSON 格式转换与数据瘦身 | `/api/map/chunk` |
| **5.2 Data Receiver** | 接收前端上传的 8 张环视图片 + JSON 描述，解析并存储 | `/api/upload/sampling_point` |
| **5.3 Spatial DB Ingestion** | 基于 MongoDB 的采样点数据持久化，支持地理空间索引 | `models/SamplingPoint.js` |
| **5.4 Radius Search Engine** | 以指定坐标为中心，使用 `$nearSphere` 进行半径范围内的采样点查询 | `/api/navigation/nearby` |

---

## 🛠️ 技术栈

- **运行环境**: Node.js (v18+)
- **Web 框架**: Express.js 4.x
- **数据库**: MongoDB 4.4+（需支持地理空间索引 `2dsphere`）
- **ORM**: Mongoose 8.x
- **文件上传**: Multer
- **HTTP 客户端**: Axios
- **环境管理**: dotenv
- **跨域支持**: CORS
- **测试框架**: Jest

---

## 📂 项目结构

```
blind-map-backend/
├── app.js                      # 主应用入口，Express 实例创建、中间件注册、路由挂载
├── config/
│   └── database.js             # MongoDB 连接、断开、状态检测封装
├── models/
│   └── SamplingPoint.js        # 采样点 Mongoose Schema 与数据库操作方法
├── routes/
│   ├── map.js                  # 5.1 OSM Overpass 代理与 GeoJSON 转换
│   ├── navigation.js           # 5.4 地理空间半径查询与采样点管理
│   └── upload.js               # 5.2 多媒体数据接收、兼容接口（upload_meta/upload_image）
├── public/
│   └── images/                 # 采样点环视图片本地存储目录
├── .env.example                # 环境变量配置模板
├── package.json
└── README.md
```

---

## 🚀 安装与启动

### 1. 克隆项目并安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制模板文件并根据实际情况修改：

```bash
cp .env.example .env
```

### 3. 启动 MongoDB

确保本地 MongoDB 服务已启动，默认监听 `mongodb://localhost:27017`。若使用远程数据库，请在 `.env` 中配置 `MONGODB_URI`。

### 4. 运行服务

开发模式（热重载）：
```bash
npm run dev
```

生产模式：
```bash
npm start
```

服务启动后，默认监听 `http://0.0.0.0:3000`。控制台将输出完整的启动日志与可用端点信息。

---

## 🔧 环境变量说明

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `PORT` | `3000` | HTTP 服务监听端口 |
| `NODE_ENV` | `development` | 运行环境：`development` / `production` |
| `MONGODB_URI` | `mongodb://localhost:27017/blind_map` | MongoDB 连接字符串 |
| `OVERPASS_API_URL` | `https://overpass-api.de/api/interpreter` | Overpass API 查询地址 |

> **注意**：在 `development` 模式下，MongoDB 连接失败不会阻止服务启动（图片上传功能仍可用，只是无法写入数据库）；在 `production` 模式下连接失败将导致进程退出。

---

## 🔌 API 接口概览

### 通用响应格式

所有接口统一返回以下结构：

```json
{
  "success": true,      // 或 false（失败时）
  "message": "提示信息",
  "data": { ... }       // 业务数据（可选）
}
```

### 1. 健康检查

| 属性 | 内容 |
|------|------|
| **Method** | `GET` |
| **Path** | `/health` |
| **描述** | 检查服务是否正常运行 |

**响应示例**：
```json
{
  "status": "ok",
  "timestamp": "2026-04-25T08:30:00.000Z",
  "service": "blind-map-backend",
  "version": "1.0.0"
}
```

### 2. 根路由（API 文档）

| 属性 | 内容 |
|------|------|
| **Method** | `GET` |
| **Path** | `/` |
| **描述** | 返回所有可用端点说明 |

---

### 3. OSM 地图数据代理

| 属性 | 内容 |
|------|------|
| **Method** | `GET` |
| **Path** | `/api/map/chunk` |
| **描述** | 查询指定边界框内的 OSM 行人相关要素，返回标准 GeoJSON |

**请求参数（Query）**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `bbox` | `string` | ✅ | 边界框，格式：`minLon,minLat,maxLon,maxLat` |

**返回要素类型**：
- `highway=pedestrian` — 步行街
- `highway=footway` — 人行道
- `highway=steps` — 台阶
- `highway=crossing` — 人行横道

**请求示例**：
```bash
curl "http://localhost:3000/api/map/chunk?bbox=116.39,39.90,116.41,39.92"
```

---

### 4. 采样点数据上传

| 属性 | 内容 |
|------|------|
| **Method** | `POST` |
| **Path** | `/api/upload/sampling_point` |
| **Content-Type** | `multipart/form-data` |
| **描述** | 上传采样点的 8 张环视图片 + JSON 描述数据 |

**表单字段说明**：

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `jsonData` | `string` | ✅ | JSON 序列化的采样点描述信息 |
| `image_N`  | `file` | — | 北向图片 |
| `image_NE` | `file` | — | 东北向图片 |
| `image_E`  | `file` | — | 东向图片 |
| `image_SE` | `file` | — | 东南向图片 |
| `image_S`  | `file` | — | 南向图片 |
| `image_SW` | `file` | — | 西南向图片 |
| `image_W`  | `file` | — | 西向图片 |
| `image_NW` | `file` | — | 西北向图片 |

**jsonData 结构示例**：
```json
{
  "point_id": "SP_20250425_001",
  "coordinates": {
    "longitude": "116°23'42''",
    "latitude": "39°54'12''"
  },
  "scene_description": "路口有盲道和语音信号灯"
}
```

> 经纬度支持**度分秒（DMS）**格式（如 `116°23'42''`），后端会自动转换为十进制度数；也支持直接传入数字。

**约束**：
- 单张图片最大 **22MB**
- 最多上传 **8 张**图片
- 仅接受 `image/jpeg`、`image/jpg`、`image/png`

---

### 5. 附近采样点查询（地理空间搜索）

| 属性 | 内容 |
|------|------|
| **Method** | `GET` |
| **Path** | `/api/navigation/nearby` |
| **描述** | 以给定坐标为中心，查询半径范围内的采样点，按距离由近到远排序 |

**请求参数（Query）**：

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `lat` | `number` | ✅ | — | 纬度（-90 ~ 90） |
| `lon` | `number` | ✅ | — | 经度（-180 ~ 180） |
| `radius` | `integer` | — | `50` | 搜索半径，单位：米（1 ~ 10000） |

**请求示例**：
```bash
curl "http://localhost:3000/api/navigation/nearby?lat=39.9042&lon=116.4074&radius=100"
```

---

### 6. 删除采样点

#### 6.1 删除单个采样点

| 属性 | 内容 |
|------|------|
| **Method** | `DELETE` |
| **Path** | `/api/navigation/point/:point_id` |
| **描述** | 根据 `point_id` 删除单个采样点记录 |

#### 6.2 删除所有采样点

| 属性 | 内容 |
|------|------|
| **Method** | `DELETE` |
| **Path** | `/api/navigation/points/all` |
| **描述** | 删除所有采样点（⚠️ 慎用，建议添加身份验证） |

---

### 7. 兼容接口（微信小程序双接口上传流程）

为适配微信小程序的分步上传逻辑，额外提供以下兼容接口：

| Method | Path | 说明 |
|--------|------|------|
| `POST` | `/api/upload/upload_meta` | 先上传 JSON 元数据，建立缓存 |
| `POST` | `/api/upload/upload_image` | 分张上传单张图片，收齐 8 张后自动入库 |
| `GET` | `/api/upload/nearby` | 兼容格式的附近查询 |

---

## 🗄️ 数据模型

### SamplingPoint（采样点）

存储在 MongoDB `sampling_points` 集合中：

| 字段 | 类型 | 说明 |
|------|------|------|
| `point_id` | `String` | 采样点唯一标识（索引） |
| `location` | `GeoJSON Point` | 地理坐标 `[longitude, latitude]`，已建立 `2dsphere` 索引 |
| `scene_description` | `String` | 场景文字描述 |
| `images` | `Object` | 8 个方向图片路径：`N`, `NE`, `E`, `SE`, `S`, `SW`, `W`, `NW` |
| `createdAt` | `Date` | 创建时间（自动） |
| `updatedAt` | `Date` | 更新时间（自动） |

---

## 💡 使用建议

1. **地理坐标顺序**：所有涉及坐标的 API 均遵循 **GeoJSON 标准**，即 `[经度, 纬度]`；但在查询参数中 `lat`/`lon` 为分开传入，请留意不要混淆。
2. **图片访问**：上传成功的图片可通过 `/public/images/{filename}` 直接访问（Express 静态文件服务）。
3. **数据库索引**：首次启动并连接 MongoDB 后，Mongoose 会自动为 `location` 字段创建 `2dsphere` 索引，这是地理空间查询的必要条件。
4. **Overpass 查询限制**：`/api/map/chunk` 单次查询范围最大约 `1° × 1°`（约 111km × 111km），超出将返回错误，建议按地图视口分块请求。

---

## 🧪 测试

```bash
npm test
```

---

## 📄 许可证

[MIT](LICENSE)
