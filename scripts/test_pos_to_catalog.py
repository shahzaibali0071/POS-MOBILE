"""Check: colour rows of one product become one listing with a picker."""
import json, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import pos_to_catalog as pc

def run(rows):
    d = Path(tempfile.mkdtemp())
    src = d / "rows.json"
    src.write_text(json.dumps({"products": rows}))
    pc.ROOT = d; (d / "src/data").mkdir(parents=True)
    pc.main(str(src), str(d))
    return json.loads((d / "src/data/products.json").read_text())["products"]

row = lambda i, color, price=500, name="Charger", stock=2, sold=0: dict(
    id=i, name=name, brand_name="Remy", model="", category="charger", sale_price=price, stock_qty=stock,
    color=color, sold_qty=sold)
out = run([row(1, "BLACK", sold=1), row(2, "white", sold=9), row(3, "Light blue"), row(4, "Red", price=600),
           row(5, "", name="Cable"), row(6, "", name="Cable"), row(7, "white, black", name="Headset"),
           row(8, "Black", stock=0), row(9, "Pink", name="Case"), row(10, "Pink", name="Case")])
by = {p["posId"]: p for p in out}
assert [c["name"] for c in by[1]["colors"]] == ["Black", "White", "Light Blue"]
assert [c["posId"] for c in by[1]["colors"]] == [1, 2, 3]
assert by[1]["colors"][2]["hex"] == "#7dd3fc" and by[1]["bestSellerRank"] == 1   # sold 1 + 9 counted together
assert "colors" not in by[4]                                   # dearer colour: own listing
assert 5 in by and 6 in by and "colors" not in by[5]            # no colours: not joined
assert "colors" not in by[7]                                    # mixed-colour row is not a colour
assert 8 not in by                                              # out of stock colour not offered
assert 9 in by and 10 in by and "colors" not in by[9]           # same colour twice: not a picker
assert all("color" not in p for p in out)
assert len({p["slug"] for p in out}) == len(out)
print("pos_to_catalog colours OK")
