@app.route("/api/admin/users", methods=["GET"])
@admin_required
def get_admin_users():
    if not supabase:
        return jsonify({"users": []})
    try:
        page = int(request.args.get("page", 1))
        limit = int(request.args.get("limit", 50))
        offset = (page - 1) * limit
        status = request.args.get("status")
        
        query = supabase.table("users").select("*", count="exact")
        if status:
            query = query.eq("status", status)
            
        result = query.range(offset, offset + limit - 1).order("created_at", desc=True).execute()
        return jsonify({"users": result.data, "total": result.count or 0})
    except Exception as e:
        return jsonify({"users": [], "error": str(e)})

@app.route("/api/admin/users/<user_id>/plan", methods=["PUT"])
@admin_required
def update_user_plan(user_id):
    if not supabase:
        return jsonify({"error": "DB not connected"}), 500
    try:
        data = request.get_json() or {}
        new_plan = data.get("plan")
        if new_plan not in ["Free", "Pro", "Enterprise"]:
            return jsonify({"error": "Invalid plan"}), 400
            
        result = supabase.table("users").update({"plan": new_plan}).eq("id", user_id).execute()
        if not result.data:
            return jsonify({"error": "User not found"}), 404
        return jsonify({"user": result.data[0]})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/admin/users/<user_id>/status", methods=["PUT"])
@admin_required
def update_user_status(user_id):
    if not supabase:
        return jsonify({"error": "DB not connected"}), 500
    try:
        data = request.get_json() or {}
        new_status = data.get("status")
        if new_status not in ["active", "suspended", "deleted"]:
            return jsonify({"error": "Invalid status"}), 400
            
        result = supabase.table("users").update({"status": new_status}).eq("id", user_id).execute()
        if not result.data:
            return jsonify({"error": "User not found"}), 404
        return jsonify({"user": result.data[0]})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/admin/users/<user_id>/referral", methods=["POST"])
@admin_required
def generate_user_referral(user_id):
    if not supabase:
        return jsonify({"error": "DB not connected"}), 500
    try:
        import uuid
        new_code = "REF-" + str(uuid.uuid4())[:8].upper()
            
        result = supabase.table("users").update({"referral_code": new_code}).eq("id", user_id).execute()
        if not result.data:
            return jsonify({"error": "User not found"}), 404
        return jsonify({"user": result.data[0]})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

