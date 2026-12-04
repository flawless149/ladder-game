import random

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

MAX_PLAYERS = 20
ROWS = 12  # 세로선 사이의 가로줄(행) 개수


def generate_ladder(num_cols, rows=ROWS):
    """사다리 가로줄 생성. bars[r][i] == True 이면 r행에서 i열과 i+1열을 잇는 가로줄이 있음."""
    bars = []
    for _ in range(rows):
        row = [False] * (num_cols - 1)
        for i in range(num_cols - 1):
            # 바로 옆에 가로줄이 있으면 겹치지 않도록 건너뜀
            if (i == 0 or not row[i - 1]) and random.random() < 0.5:
                row[i] = True
        bars.append(row)
    return bars


def trace(bars, start):
    """start 열에서 출발해 내려갔을 때 각 행마다의 열 위치 목록을 반환 (길이: 행 수 + 1)."""
    col = start
    path = [col]
    for row in bars:
        if col < len(row) and row[col]:
            col += 1
        elif col > 0 and row[col - 1]:
            col -= 1
        path.append(col)
    return path


def build_result(names, results):
    """이름과 결과 목록으로 사다리 데이터를 구성."""
    n = len(names)
    bars = generate_ladder(n)

    players = []
    for start, name in enumerate(names):
        path = trace(bars, start)
        end = path[-1]
        players.append({
            "name": name,
            "start": start,
            "end": end,
            "result": results[end],
            "path": path,
        })

    return {
        "rows": ROWS,
        "bars": [[i for i, on in enumerate(row) if on] for row in bars],
        "results": results,
        "players": players,
    }


@app.route("/")
def index():
    return render_template("index.html", max_players=MAX_PLAYERS)


@app.route("/api/ladder", methods=["POST"])
def api_ladder():
    data = request.get_json(silent=True) or {}
    names = [str(x).strip() for x in data.get("names", [])]
    results = [str(x).strip() for x in data.get("results", [])]

    if not (2 <= len(names) <= MAX_PLAYERS):
        return jsonify({"error": f"참여자는 2명 이상 {MAX_PLAYERS}명 이하여야 합니다."}), 400
    if any(not name for name in names):
        return jsonify({"error": "모든 참여자 이름을 입력해주세요."}), 400

    # 결과가 비어 있거나 부족하면 기본값으로 채움
    results = [r if r else f"결과 {i + 1}" for i, r in enumerate(results[:len(names)])]
    while len(results) < len(names):
        results.append(f"결과 {len(results) + 1}")

    return jsonify(build_result(names, results))


if __name__ == "__main__":
    app.run(debug=True)
