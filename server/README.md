# Server

FastAPI 后端服务，采用前后端分离架构。分层刻意贴近 SpringBoot，方便快速上手。

## 目录结构

```
server/
├── main.py                     # 启动类：创建 FastAPI 实例、注册中间件和路由
├── .env                        # 本地配置（已 gitignore）
├── script.sql                  # 建库建表脚本，由 DBA / 部署执行
├── app/
│   ├── api/
│   │   └── v1/
│   │       ├── router.py       # 路由聚合：统一挂载 /api/v1 下的模块
│   │       └── user_controller.py  # Controller：/api/v1/user
│   ├── services/
│   │   └── user_service.py     # Service：业务逻辑与事务
│   ├── repositories/
│   │   └── user_repo.py        # Repository：ORM 数据访问
│   ├── schemas/
│   │   └── user.py             # DTO/VO：请求响应模型（Pydantic）
│   ├── models/
│   │   ├── base.py             # ORM Base
│   │   └── user.py             # Entity：SQLAlchemy ORM 模型
│   ├── utils/
│   │   ├── db.py               # Engine / Session / get_db
│   │   └── logger.py           # 日志配置
│   └── common/
│       ├── config.py           # 配置：application.yml 的替代
│       ├── errors.py           # 业务异常
│       └── response.py         # 统一响应体 Result<T>
└── requirements.txt
```

## 与 SpringBoot 的对应关系

| SpringBoot | 本项目 | 说明 |
| --- | --- | --- |
| 启动类 `@SpringBootApplication` | `main.py` 的 `create_app()` | 创建应用、装配组件 |
| `application.yml` | `app/common/config.py` + `.env` | Pydantic Settings 读取配置 |
| `@RestController` | `app/api/v1/*_controller.py` | 用 `APIRouter` 代替 |
| `@RequestMapping("/api/v1")` | `api_router` + `include_router(prefix=...)` | `router.py` 做聚合 |
| `@Service` | `app/services/*_service.py` | 普通函数，无需注解 |
| `@Repository` / Mapper | `app/repositories/*_repo.py` | ORM 数据访问 |
| `@Entity` | `app/models/*.py` | SQLAlchemy 模型 |
| DTO / VO | `app/schemas/*.py` | Pydantic `BaseModel` |
| 数据库连接 | `app/utils/db.py` | Engine / Session / `get_db` |
| `Result<T>` | `app/common/response.py` | 泛型 `Result` |

一个请求的调用链：

```
main.py → api/v1/router.py → api/v1/*_controller.py（Controller）
        → services/*_service.py（Service：业务 + 事务）
        → repositories/*_repo.py（Repository：ORM 查询）
        → models/*.py（ORM 实体）
        → common/response.py（统一包装）
```

分层边界：

- Controller 只收 DTO、调 Service、返 VO，不碰 Session 和 ORM。
- Service 管业务判断和事务 `commit`，不写查询、不拼 SQL。
- Repository 只管 ORM 读写，不写业务、不 `commit`。
- 代码中禁止手写 SQL 字符串。

## 启动

```bash
cd server

# Windows（使用项目虚拟环境）
.venv\Scripts\python.exe main.py

# macOS / Linux
.venv/bin/python main.py
```

或者开发模式热重载：

```bash
.venv/Scripts/python.exe -m uvicorn main:app --reload
```

- 接口文档（Swagger）：<http://127.0.0.1:8000/docs>
- 表结构由 DBA / 部署执行 `script.sql` 初始化，应用启动不执行 DDL。

## 创建用户

```bash
curl -X POST http://127.0.0.1:8000/api/v1/user \
  -H "Content-Type: application/json" \
  -d '{"username":"tom","password":"123456","nickname":"汤姆"}'
```

```json
{"code":0,"message":"success","data":{"id":"...","username":"tom","nickname":"汤姆"}}
```

## 新增一个模块

1. 在 `app/schemas/` 定义 DTO / VO；
2. 在 `app/models/` 定义 ORM 实体；
3. 在 `app/repositories/` 写数据访问；
4. 在 `app/services/` 写业务逻辑与事务；
5. 在 `app/api/v1/` 新建 `*_controller.py`，用 `APIRouter` 定义接口；
6. 在 `app/api/v1/router.py` 中 `include_router` 注册。
