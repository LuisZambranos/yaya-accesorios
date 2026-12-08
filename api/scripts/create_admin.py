"""Script CLI para crear o actualizar el usuario administrador inicial.

Uso desde /api:
    python -m scripts.create_admin --email admin@yaya.cl --password TuPasswordSegura
"""

import argparse
import getpass
import sys
from pathlib import Path

API_DIR = Path(__file__).resolve().parents[1]
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))

from sqlalchemy import select  # noqa: E402

from app.core.database import SessionLocal  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models.user import User  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="Crea el usuario admin inicial de Accesorios Yaya")
    parser.add_argument("--email", help="Correo del administrador")
    parser.add_argument("--password", help="Contraseña (mínimo 8 caracteres)")
    args = parser.parse_args()

    email = (args.email or input("Correo admin: ")).strip().lower()
    password = args.password or getpass.getpass("Contraseña admin (mín. 8 caracteres): ")

    if len(password) < 8:
        print("Error: la contraseña debe tener al menos 8 caracteres.", file=sys.stderr)
        sys.exit(1)

    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email))
        if user:
            user.password_hash = hash_password(password)
            user.role = "admin"
            action = "actualizado"
        else:
            user = User(
                email=email,
                password_hash=hash_password(password),
                role="admin",
            )
            db.add(user)
            action = "creado"

        db.commit()
        print(f"Usuario administrador '{email}' {action} correctamente.")


if __name__ == "__main__":
    main()
