from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models import CampusOrder, PrintJob
from app.schemas import OrderCreate, OrderItemInput, OrderOut, PrintJobCreate, PrintJobOut

router = APIRouter(prefix="/api/v1/commerce", tags=["Zwinkit Commerce & Print"])

_CATALOG = [
    {"item_id": "c1", "name": "Cold Coffee + Paneer Wrap", "category": "Canteen", "price_inr": 110},
    {"item_id": "c2", "name": "Masala Dosa + Filter Coffee", "category": "Canteen", "price_inr": 85},
    {"item_id": "s1", "name": "A4 Practical Lab File (Spiral)", "category": "Stationery", "price_inr": 45},
    {"item_id": "s2", "name": "Scientific Calculator Rental (24h)", "category": "Peer Gear", "price_inr": 30},
]

_ORDER_NEXT = {
    "placed": "preparing",
    "preparing": "out_for_delivery",
    "out_for_delivery": "delivered",
    "delivered": "delivered",
}

_PRINT_NEXT = {
    "queued": "printing",
    "printing": "ready_for_pickup",
    "ready_for_pickup": "picked_up",
    "picked_up": "picked_up",
}


@router.get("/catalog")
async def get_catalog() -> list[dict]:
    return _CATALOG


@router.get("/orders", response_model=list[OrderOut])
async def list_orders(db: AsyncSession = Depends(get_db)) -> list[OrderOut]:
    rows = (await db.execute(select(CampusOrder).order_by(CampusOrder.id.desc()))).scalars().all()
    return [
        OrderOut(
            id=r.id,
            student_name=r.student_name,
            delivery_point=r.delivery_point,
            items=[OrderItemInput(**item) for item in json.loads(r.items_json)],
            total_inr=r.total_inr,
            status=r.status,
        )
        for r in rows
    ]


@router.post("/orders", response_model=OrderOut, status_code=201)
async def create_order(payload: OrderCreate, db: AsyncSession = Depends(get_db)) -> OrderOut:
    total = round(sum(i.qty * i.price_inr for i in payload.items), 2)
    row = CampusOrder(
        student_name=payload.student_name,
        delivery_point=payload.delivery_point,
        items_json=json.dumps([i.model_dump() for i in payload.items]),
        total_inr=total,
        status="placed",
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return OrderOut(
        id=row.id,
        student_name=row.student_name,
        delivery_point=row.delivery_point,
        items=payload.items,
        total_inr=row.total_inr,
        status=row.status,
    )


@router.patch("/orders/{order_id}/advance", response_model=OrderOut)
async def advance_order(order_id: int, db: AsyncSession = Depends(get_db)) -> OrderOut:
    row = await db.get(CampusOrder, order_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Order not found")
    row.status = _ORDER_NEXT.get(row.status, "delivered")
    await db.commit()
    await db.refresh(row)
    return OrderOut(
        id=row.id,
        student_name=row.student_name,
        delivery_point=row.delivery_point,
        items=[OrderItemInput(**item) for item in json.loads(row.items_json)],
        total_inr=row.total_inr,
        status=row.status,
    )


@router.get("/print-jobs", response_model=list[PrintJobOut])
async def list_print_jobs(db: AsyncSession = Depends(get_db)) -> list[PrintJobOut]:
    rows = (await db.execute(select(PrintJob).order_by(PrintJob.id.desc()))).scalars().all()
    return [
        PrintJobOut(
            id=r.id,
            student_name=r.student_name,
            filename=r.filename,
            pages=r.pages,
            copies=r.copies,
            color_mode=r.color_mode,
            pickup_hub=r.pickup_hub,
            cost_inr=r.cost_inr,
            status=r.status,
        )
        for r in rows
    ]


@router.post("/print-jobs", response_model=PrintJobOut, status_code=201)
async def create_print_job(payload: PrintJobCreate, db: AsyncSession = Depends(get_db)) -> PrintJobOut:
    rate = 5.0 if payload.color_mode == "color" else 2.0
    cost = round(payload.pages * payload.copies * rate, 2)
    row = PrintJob(
        student_name=payload.student_name,
        filename=payload.filename,
        pages=payload.pages,
        copies=payload.copies,
        color_mode=payload.color_mode,
        pickup_hub=payload.pickup_hub,
        cost_inr=cost,
        status="queued",
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return PrintJobOut(
        id=row.id,
        student_name=row.student_name,
        filename=row.filename,
        pages=row.pages,
        copies=row.copies,
        color_mode=row.color_mode,
        pickup_hub=row.pickup_hub,
        cost_inr=row.cost_inr,
        status=row.status,
    )


@router.patch("/print-jobs/{job_id}/advance", response_model=PrintJobOut)
async def advance_print_job(job_id: int, db: AsyncSession = Depends(get_db)) -> PrintJobOut:
    row = await db.get(PrintJob, job_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Print job not found")
    row.status = _PRINT_NEXT.get(row.status, "picked_up")
    await db.commit()
    await db.refresh(row)
    return PrintJobOut(
        id=row.id,
        student_name=row.student_name,
        filename=row.filename,
        pages=row.pages,
        copies=row.copies,
        color_mode=row.color_mode,
        pickup_hub=row.pickup_hub,
        cost_inr=row.cost_inr,
        status=row.status,
    )
