from flask import Blueprint, jsonify, request
import random

sudoku_bp = Blueprint("sudoku", __name__)

def valid(board, r, c, n):
    # check row and col
    for i in range(9):
        if board[r][i] == n or board[i][c] == n:
            return False
    # check 3x3 box
    br, bc = 3 * (r // 3), 3 * (c // 3)
    for i in range(br, br + 3):
        for j in range(bc, bc + 3):
            if board[i][j] == n:
                return False
    return True

def solve(board, depth=0):
    if depth > 5000:
        return False

    for r in range(9):
        for c in range(9):
            if board[r][c] == 0:
                for n in range(1, 10):
                    if valid(board, r, c, n):
                        board[r][c] = n
                        if solve(board, depth + 1):

                            return True
                        board[r][c] = 0
                return False
    return True

def fill_box(board, row, col):
    nums = list(range(1, 10))
    random.shuffle(nums)
    for i in range(3):
        for j in range(3):
            board[row + i][col + j] = nums.pop()

def generate_full_board():
    board = [[0] * 9 for _ in range(9)]

    # fill diagonal 3x3 boxes to reduce complexity
    for i in range(0, 9, 3):
        fill_box(board, i, i)

    solve(board)
    return board


def remove_cells(board, difficulty):
    remove_count = {"easy": 40, "medium": 50, "hard": 60}[difficulty]
    while remove_count > 0:
        r, c = random.randint(0, 8), random.randint(0, 8)
        if board[r][c] != 0:
            board[r][c] = 0
            remove_count -= 1
    return board

@sudoku_bp.route("/generate", methods=["GET"])
def generate_sudoku():
    difficulty = request.args.get("difficulty", "easy")
    max_tries = 5
    for _ in range(max_tries):
        board = generate_full_board()
        board = remove_cells(board, difficulty)
        test_board = [row[:] for row in board]
        if solve(test_board):
            break
    else:
        # fallback easy puzzle if still fails
        board = remove_cells(generate_full_board(), "easy")


    return jsonify({"board": board, "difficulty": difficulty})

