from flask import Flask, jsonify, request, send_from_directory, send_file
from flask_cors import CORS
import json, os, datetime, re

app = Flask(__name__, static_folder=".")
CORS(app)

DATA_FILE = os.path.join(os.path.dirname(__file__), "api", "products.json")
CONTACTS_FILE = os.path.join(os.path.dirname(__file__), "api", "contacts.json")
NEWSLETTER_FILE = os.path.join(os.path.dirname(__file__), "api", "newsletter.json")

def load_json(path, default=[]):
    if not os.path.exists(path):
        return default
    with open(path) as f:
        return json.load(f)

def save_json(path, data):
    with open(path, "w") as f:
        json.dump(data, f, indent=2)

# ── Static files ──────────────────────────────────────────────────────────────
@app.route("/")
def index():
    return send_file(os.path.join(os.path.dirname(__file__), "index.html"))

@app.route("/<path:path>")
def static_files(path):
    return send_from_directory(os.path.dirname(__file__), path)

# ── Products API ──────────────────────────────────────────────────────────────
@app.route("/api/products")
def get_products():
    products = load_json(DATA_FILE)
    category = request.args.get("category")
    if category and category != "all":
        products = [p for p in products if p["category"].lower() == category.lower()]
    return jsonify({"success": True, "data": products, "count": len(products)})

@app.route("/api/products/<int:pid>")
def get_product(pid):
    products = load_json(DATA_FILE)
    product = next((p for p in products if p["id"] == pid), None)
    if not product:
        return jsonify({"success": False, "error": "Product not found"}), 404
    return jsonify({"success": True, "data": product})

# ── Contact API ───────────────────────────────────────────────────────────────
@app.route("/api/contact", methods=["POST"])
def contact():
    data = request.get_json()
    required = ["name", "email", "message"]
    for field in required:
        if not data.get(field, "").strip():
            return jsonify({"success": False, "error": f"'{field}' is required"}), 400
    if not re.match(r"[^@]+@[^@]+\.[^@]+", data["email"]):
        return jsonify({"success": False, "error": "Invalid email address"}), 400

    contacts = load_json(CONTACTS_FILE)
    contacts.append({
        "id": len(contacts) + 1,
        "name": data["name"].strip(),
        "email": data["email"].strip(),
        "message": data["message"].strip(),
        "timestamp": datetime.datetime.utcnow().isoformat()
    })
    save_json(CONTACTS_FILE, contacts)
    return jsonify({"success": True, "message": "Message received. We'll be in touch soon."})

# ── Newsletter API ────────────────────────────────────────────────────────────
@app.route("/api/newsletter", methods=["POST"])
def newsletter():
    data = request.get_json()
    email = data.get("email", "").strip()
    if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
        return jsonify({"success": False, "error": "Invalid email address"}), 400

    subscribers = load_json(NEWSLETTER_FILE)
    if any(s["email"] == email for s in subscribers):
        return jsonify({"success": False, "error": "Already subscribed."})

    subscribers.append({"email": email, "timestamp": datetime.datetime.utcnow().isoformat()})
    save_json(NEWSLETTER_FILE, subscribers)
    return jsonify({"success": True, "message": "Welcome to REDONE. You're in."})

# ── Stats API ─────────────────────────────────────────────────────────────────
@app.route("/api/stats")
def stats():
    return jsonify({
        "success": True,
        "data": {
            "products": len(load_json(DATA_FILE)),
            "subscribers": len(load_json(NEWSLETTER_FILE)),
            "contacts": len(load_json(CONTACTS_FILE))
        }
    })

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print("\n  ██████╗ ███████╗██████╗  ██████╗ ███╗   ██╗███████╗")
    print("  ██╔══██╗██╔════╝██╔══██╗██╔═══██╗████╗  ██║██╔════╝")
    print("  ██████╔╝█████╗  ██║  ██║██║   ██║██╔██╗ ██║█████╗  ")
    print("  ██╔══██╗██╔══╝  ██║  ██║██║   ██║██║╚██╗██║██╔══╝  ")
    print("  ██║  ██║███████╗██████╔╝╚██████╔╝██║ ╚████║███████╗")
    print("  ╚═╝  ╚═╝╚══════╝╚═════╝  ╚═════╝ ╚═╝  ╚═══╝╚══════╝")
    print(f"  ── SPORT ──────── http://localhost:{port} ───────────\n")
    app.run(debug=False, port=port, host="0.0.0.0")
