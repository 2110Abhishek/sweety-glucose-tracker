import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ReadingForm from "../components/ReadingForm";

describe("ReadingForm", () => {
  it("renders with default date and unselected time slot", () => {
    render(<ReadingForm defaultDate="2026-10-15" onSubmit={vi.fn()} />);

    expect(screen.getByLabelText("Date")).toHaveValue("2026-10-15");
    expect(screen.getByLabelText("Time slot")).toHaveValue("");
    expect(screen.getByLabelText("Glucose value")).toHaveValue("");
  });

  it("shows validation errors when submitted empty", async () => {
    const onSubmit = vi.fn();
    render(<ReadingForm defaultDate="2026-10-15" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: "Save reading" }));

    expect(
      await screen.findByText("Please select a valid time slot.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Please enter a glucose value.")
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects decimal and out-of-range glucose values", async () => {
    const onSubmit = vi.fn();
    render(<ReadingForm defaultDate="2026-10-15" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Time slot"), {
      target: { value: "AFTER_LUNCH" },
    });
    fireEvent.change(screen.getByLabelText("Glucose value"), {
      target: { value: "120.5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save reading" }));

    expect(
      await screen.findByText("Please enter a valid whole number.")
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Glucose value"), {
      target: { value: "35" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save reading" }));

    expect(
      await screen.findByText("Glucose value must be between 40 and 600 mg/dl.")
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits valid reading data", async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<ReadingForm defaultDate="2026-10-15" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Time slot"), {
      target: { value: "MORNING_FASTING" },
    });
    fireEvent.change(screen.getByLabelText("Glucose value"), {
      target: { value: "95" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save reading" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 95,
      });
    });
  });

  it("pre-fills fields in edit mode and displays API error messages", async () => {
    const onSubmit = vi.fn().mockRejectedValue({
      response: {
        data: {
          message: "You already have an After lunch reading for this date.",
          errors: [
            {
              field: "time_slot",
              message: "You already have an After lunch reading for this date.",
            },
          ],
        },
      },
    });

    render(
      <ReadingForm
        initialReading={{
          id: "reading-1",
          reading_date: "2026-10-15",
          time_slot: "AFTER_LUNCH",
          value: 145,
        }}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByLabelText("Time slot")).toHaveValue("AFTER_LUNCH");
    expect(screen.getByLabelText("Glucose value")).toHaveValue("145");

    fireEvent.click(screen.getByRole("button", { name: "Update reading" }));

    const matches = await screen.findAllByText(
      "You already have an After lunch reading for this date."
    );
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });
});

