from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import sqlite3
from urllib.parse import parse_qs, urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("DB_PATH", os.path.join(BASE_DIR, "feijoada.db"))
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "Went3r17@")


def init_db():
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                address TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                customer_email TEXT NOT NULL,
                address TEXT NOT NULL,
                payment_method TEXT NOT NULL,
                items_json TEXT NOT NULL,
                subtotal REAL NOT NULL,
                delivery_fee REAL NOT NULL,
                total REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'ativo',
                created_at TEXT NOT NULL,
                cancelled_at TEXT
            )
            """
        )
        conn.commit()


def row_to_user(row):
    return {
        "id": row[0],
        "name": row[1],
        "email": row[2],
        "password": row[3],
        "address": row[4],
        "createdAt": row[5],
    }


def row_to_order(row):
    try:
        items = json.loads(row[5])
    except Exception:
        items = []
    return {
        "id": row[0],
        "customerName": row[1],
        "customerEmail": row[2],
        "address": row[3],
        "paymentMethod": row[4],
        "items": items,
        "subtotal": row[6],
        "deliveryFee": row[7],
        "total": row[8],
        "status": row[9],
        "createdAt": row[10],
        "cancelledAt": row[11],
    }


class FeijoadaHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def is_admin_authorized(self):
        return self.headers.get("X-Admin-Password", "") == ADMIN_PASSWORD

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/users":
            if not self.is_admin_authorized():
                self.send_json(401, {"error": "Acesso restrito ao ADM."})
                return
            with sqlite3.connect(DB_PATH) as conn:
                rows = conn.execute(
                    "SELECT id, name, email, password, address, created_at "
                    "FROM users ORDER BY id DESC"
                ).fetchall()
            self.send_json(200, {"users": [row_to_user(r) for r in rows]})
            return

        if parsed.path == "/api/orders":
            query = parse_qs(parsed.query)
            email_filter = (query.get("email", [""])[0] or "").strip().lower()

            if self.is_admin_authorized():
                with sqlite3.connect(DB_PATH) as conn:
                    rows = conn.execute(
                        "SELECT id, customer_name, customer_email, address, payment_method, "
                        "items_json, subtotal, delivery_fee, total, status, created_at, cancelled_at "
                        "FROM orders ORDER BY id DESC"
                    ).fetchall()
                self.send_json(200, {"orders": [row_to_order(r) for r in rows]})
                return

            if email_filter:
                with sqlite3.connect(DB_PATH) as conn:
                    rows = conn.execute(
                        "SELECT id, customer_name, customer_email, address, payment_method, "
                        "items_json, subtotal, delivery_fee, total, status, created_at, cancelled_at "
                        "FROM orders WHERE customer_email = ? ORDER BY id DESC",
                        (email_filter,),
                    ).fetchall()
                self.send_json(200, {"orders": [row_to_order(r) for r in rows]})
                return

            self.send_json(401, {"error": "Acesso restrito ao ADM."})
            return

        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        try:
            data = self.read_json()
        except Exception:
            self.send_json(400, {"error": "JSON inválido."})
            return

        if parsed.path == "/api/register":
            name = str(data.get("name", "")).strip()
            email = str(data.get("email", "")).strip().lower()
            address = str(data.get("address", "")).strip()
            password = str(data.get("password", ""))

            if not name or not email or not address or len(password) < 4:
                self.send_json(400, {"error": "Preencha todos os campos obrigatórios."})
                return

            created_at = datetime.now().isoformat(timespec="seconds")
            try:
                with sqlite3.connect(DB_PATH) as conn:
                    cur = conn.execute(
                        "INSERT INTO users (name, email, password, address, created_at) "
                        "VALUES (?, ?, ?, ?, ?)",
                        (name, email, password, address, created_at),
                    )
                    conn.commit()
                    user_id = cur.lastrowid
            except sqlite3.IntegrityError:
                self.send_json(409, {"error": "Já existe uma conta com este e-mail."})
                return

            self.send_json(
                201,
                {
                    "user": {
                        "id": user_id,
                        "name": name,
                        "email": email,
                        "password": password,
                        "address": address,
                        "createdAt": created_at,
                    }
                },
            )
            return

        if parsed.path == "/api/admin/login":
            password = str(data.get("password", ""))
            if password != ADMIN_PASSWORD:
                self.send_json(401, {"error": "Senha de ADM incorreta."})
                return
            self.send_json(200, {"ok": True})
            return

        if parsed.path == "/api/login":
            email = str(data.get("email", "")).strip().lower()
            password = str(data.get("password", ""))
            with sqlite3.connect(DB_PATH) as conn:
                row = conn.execute(
                    "SELECT id, name, email, password, address, created_at "
                    "FROM users WHERE email = ? AND password = ?",
                    (email, password),
                ).fetchone()
            if not row:
                self.send_json(401, {"error": "E-mail ou senha inválidos."})
                return
            self.send_json(200, {"user": row_to_user(row)})
            return

        if parsed.path == "/api/orders":
            customer_name = str(data.get("customerName", "")).strip()
            customer_email = str(data.get("customerEmail", "")).strip().lower()
            address = str(data.get("address", "")).strip()
            payment_method = str(data.get("paymentMethod", "")).strip()
            items = data.get("items", [])
            subtotal = float(data.get("subtotal", 0))
            delivery_fee = float(data.get("deliveryFee", 0))
            total = float(data.get("total", 0))

            if not customer_name or not customer_email or not address or not items:
                self.send_json(400, {"error": "Dados do pedido incompletos."})
                return

            created_at = datetime.now().isoformat(timespec="seconds")
            items_json = json.dumps(items, ensure_ascii=False)
            with sqlite3.connect(DB_PATH) as conn:
                cur = conn.execute(
                    "INSERT INTO orders (customer_name, customer_email, address, payment_method, "
                    "items_json, subtotal, delivery_fee, total, status, created_at, cancelled_at) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ativo', ?, NULL)",
                    (
                        customer_name,
                        customer_email,
                        address,
                        payment_method,
                        items_json,
                        subtotal,
                        delivery_fee,
                        total,
                        created_at,
                    ),
                )
                conn.commit()
                order_id = cur.lastrowid
                row = conn.execute(
                    "SELECT id, customer_name, customer_email, address, payment_method, "
                    "items_json, subtotal, delivery_fee, total, status, created_at, cancelled_at "
                    "FROM orders WHERE id = ?",
                    (order_id,),
                ).fetchone()

            self.send_json(201, {"order": row_to_order(row)})
            return

        if parsed.path.startswith("/api/orders/") and parsed.path.endswith("/cancel"):
            if not self.is_admin_authorized():
                self.send_json(401, {"error": "Acesso restrito ao ADM."})
                return
            parts = [p for p in parsed.path.split("/") if p]
            if len(parts) != 4 or not parts[2].isdigit():
                self.send_json(400, {"error": "ID de pedido inválido."})
                return
            order_id = int(parts[2])
            cancelled_at = datetime.now().isoformat(timespec="seconds")
            with sqlite3.connect(DB_PATH) as conn:
                conn.execute(
                    "UPDATE orders SET status = 'cancelado', cancelled_at = ? WHERE id = ?",
                    (cancelled_at, order_id),
                )
                conn.commit()
                row = conn.execute(
                    "SELECT id, customer_name, customer_email, address, payment_method, "
                    "items_json, subtotal, delivery_fee, total, status, created_at, cancelled_at "
                    "FROM orders WHERE id = ?",
                    (order_id,),
                ).fetchone()
            if not row:
                self.send_json(404, {"error": "Pedido não encontrado."})
                return
            self.send_json(200, {"order": row_to_order(row)})
            return

        self.send_json(404, {"error": "Rota não encontrada."})

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/users/"):
            if not self.is_admin_authorized():
                self.send_json(401, {"error": "Acesso restrito ao ADM."})
                return
            user_id = parsed.path.rsplit("/", 1)[-1]
            if not user_id.isdigit():
                self.send_json(400, {"error": "ID inválido."})
                return
            with sqlite3.connect(DB_PATH) as conn:
                conn.execute("DELETE FROM users WHERE id = ?", (int(user_id),))
                conn.commit()
            self.send_json(200, {"ok": True})
            return
        self.send_json(404, {"error": "Rota não encontrada."})


if __name__ == "__main__":
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    init_db()
    port = int(os.environ.get("PORT", 8000))
    print(f"Servidor Nadia's Feijoada rodando na porta {port}")
    print(f"Banco SQLite em: {DB_PATH}")
    ThreadingHTTPServer(("0.0.0.0", port), FeijoadaHandler).serve_forever()   
