# 車の画像を読む。画像は、前・後ろ・左・右の4つの絵が1枚に入ったもの
#   CARIMG=画像のフォルダ（1.jpg, 2.jpg, …）  CARWORK=途中の結果を置くフォルダ  CARMODELS=切り抜き用モデルのフォルダ
import sys, os
import numpy as np, cv2
from PIL import Image
UP = os.environ.get("CARIMG", "images")
WORK = os.environ.get("CARWORK", "work")
MODELS = os.environ.get("CARMODELS", "models")
# 番号, 前後の絵の地面の高さ, 横の絵の地面の高さ（元の画像の画素）
CARS = [
 (1,432,743),(2,432,743),(3,384,717),(4,359,728),
 (5,405,725),(6,410,760),(7,381,734),(8,409,759),
 (9,390,723),(10,432,743),(11,432,743),(12,391,741),
 (13,399,743),(14,395,741),(15,413,756),(16,390,716),
 (17,389,727),(18,387,724),(19,390,743),(20,396,759),
 (21,413,743),(22,394,695),(23,391,762)]
def boxes(n):
    _, gy, sy = CARS[n-1]
    top = max(0, gy-330)
    return {"front": (4, top, 572, gy+10), "rear": (580, top, 1148, gy+10), "left": (4, sy-262, 572, sy+10), "right": (580, sy-262, 1148, sy+10)}
def load(n):
    return cv2.imread(os.path.join(UP, f"{n}.jpg"), cv2.IMREAD_COLOR)
