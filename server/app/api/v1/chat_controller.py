from fastapi import APIRouter, Depends , Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.response import Result
from app.utils.db import get_db
from app.utils.logger import get_logger
from app.common.context import context


router = APIRouter(prefix="/chat", tags=["chat"])
log = get_logger(__name__)
