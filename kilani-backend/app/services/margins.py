"""أقل سعر بيع = أعلى سعر شراء من الموردين + هامش الربح. وكمان الموردين المحذوفين."""
from sqlalchemy import BigInteger, Column, Date, Integer, func, select
from ..db import engine
from ..models import Base, Product, RegionProduct, SupplierProduct


class ProductMargin(Base):
    __tablename__ = "product_margins"
    product_id = Column(Integer, primary_key=True)
    margin_c = Column(BigInteger, nullable=False)


class HiddenSupplier(Base):
    __tablename__ = "hidden_suppliers"
    supplier_id = Column(Integer, primary_key=True)


class DayConfirm(Base):
    __tablename__ = "day_confirms"
    day = Column(Date, primary_key=True)
    by_id = Column(Integer)


Base.metadata.create_all(engine, tables=[ProductMargin.__table__, HiddenSupplier.__table__, DayConfirm.__table__])


def apply(db, pid):
    db.flush()
    m, p = db.get(ProductMargin, pid), db.get(Product, pid)
    if not m or not p:
        return
    top = db.scalar(select(func.max(SupplierProduct.cost_c)).where(SupplierProduct.product_id == pid)) or p.cost_c
    if not top:
        return
    p.cost_c, p.price_c = top, top + m.margin_c
    for r in db.scalars(select(RegionProduct).where(RegionProduct.product_id == pid, RegionProduct.price_c < p.price_c)):
        r.price_c = p.price_c


def apply_all(db):
    db.flush()
    for pid in db.scalars(select(ProductMargin.product_id)).all():
        apply(db, pid)
