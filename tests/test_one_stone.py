"""One stone of a sheet, drawn alone, is that sheet's stone (ADR 0024 s.9)."""

import pytest

from nodule.variety import StoneRecipe, draw_sheet_stone
from nodule.variety.draw import finish_stone, sheet_plan
from nodule.variety.types import draw_type_sheet, draw_type_stone

PICKS = [(0, 0), (3, 5), (7, 9), (11, 11)]  # (seed, stone) from the shared sheets


@pytest.mark.parametrize(("seed", "i"), PICKS)
def test_one_stone_is_the_sheets_stone(sheets: list[StoneRecipe], seed: int, i: int) -> None:
    one = draw_sheet_stone(seed, i)
    assert one == sheets[12 * seed + i]
    # Negative control: the comparison tells stones apart (the next stone differs).
    assert one != sheets[12 * seed + (i + 1) % 12]


def test_combination_stone_drawn_alone() -> None:
    """Sheet 68 stone 9 takes a combination (crystals with plumes, about 1 in 75 crystal
    stones), which the sheet decides from its plan alone."""
    plan = sheet_plan(68)
    assert plan.combos == {8: "plumes"}
    rec = finish_stone(plan, 8)
    assert rec.crystals is not None
    assert rec.plumes is not None
    assert finish_stone(plan, 8) == rec  # the plan keeps its streams unstarted


def test_type_stone_is_the_type_sheets_stone() -> None:
    sheet = draw_type_sheet(2)
    assert draw_type_stone(2, 2) == sheet[2]
    assert draw_type_stone(2, 2) != sheet[3]


@pytest.mark.parametrize("index", [-1, 12])
def test_index_outside_the_sheet(index: int) -> None:
    with pytest.raises(ValueError, match="outside a sheet"):
        draw_sheet_stone(1, index)
    with pytest.raises(ValueError, match="outside a sheet"):
        draw_type_stone(1, index)
