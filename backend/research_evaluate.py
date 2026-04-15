#!/usr/bin/env python3
"""
One-time research evaluation script for NyayaSetu IEEE paper.

Usage:
    python research_evaluate.py              # Full evaluation (needs GROQ_API_KEY)
    python research_evaluate.py --skip-rag  # ML-only, no Groq API calls (~30s)

Outputs: backend/models/research_results.json
"""
import os
import sys
import json
import time
import argparse

# Ensure imports resolve relative to backend/
sys.path.insert(0, os.path.dirname(__file__))

from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from services.prediction_service import load_model

OUTPUT_PATH = os.path.join(os.path.dirname(__file__), "models", "research_results.json")


def main():
    parser = argparse.ArgumentParser(description="Generate research_results.json for IEEE paper.")
    parser.add_argument(
        "--skip-rag",
        action="store_true",
        help="Skip RAG evaluation (no Groq API calls required)",
    )
    args = parser.parse_args()

    print("=" * 60)
    print("  NyayaSetu — IEEE Research Evaluation Script")
    print("=" * 60)

    # Load ML model first (needed by research_service)
    print("\n[1/5] Loading ML model...")
    load_model()

    # --- Baseline model comparison ---
    print("\n[2/5] Running baseline model comparison (LR + RF + XGBoost)...")
    print("      This trains 3 models with 5-fold CV — takes ~2-4 minutes.")
    from services.research_service import (
        run_baseline_comparison,
        run_error_analysis,
        run_ablation_study,
        get_dataset_stats,
    )
    t0 = time.time()
    baseline = run_baseline_comparison()
    print(f"      Done in {time.time()-t0:.1f}s")

    # --- Error analysis ---
    print("\n[3/5] Running error analysis...")
    t0 = time.time()
    errors = run_error_analysis()
    print(f"      Found {len(errors)} misclassified cases in {time.time()-t0:.1f}s")

    # --- Dataset statistics ---
    print("\n[4/5] Collecting dataset statistics...")
    t0 = time.time()
    dataset_stats = get_dataset_stats()
    print(f"      Done in {time.time()-t0:.1f}s")

    # --- Ablation study + RAG evaluation ---
    ablation = {}
    rag_evaluation = []

    if not args.skip_rag:
        print("\n[5/5] Running ablation study + RAG evaluation (needs GROQ_API_KEY)...")
        print("      Ablation: 3 configs × 3 cases = 9 LLM calls...")
        t0 = time.time()
        ablation = run_ablation_study()
        print(f"      Ablation done in {time.time()-t0:.1f}s")

        print("      RAG evaluation: 10 queries × 2 modes = 20 LLM calls (~90s)...")
        from services.rag_evaluation_service import evaluate_all_queries
        t0 = time.time()
        rag_evaluation = evaluate_all_queries()
        print(f"      RAG evaluation done in {time.time()-t0:.1f}s")
    else:
        print("\n[5/5] Skipping RAG evaluation (--skip-rag). Run without flag to include.")
        ablation = {
            "configurations": {
                "full": "ML prediction + RAG context retrieval + LLM explanation",
                "no_rag": "ML prediction + LLM explanation without retrieval",
                "rag_only": "RAG retrieval + LLM answer without ML prediction",
            },
            "results": [],
            "summary": {
                "note": "Ablation results not generated. Run without --skip-rag to generate."
            },
        }

    # --- Assemble and save ---
    results = {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "project": "NyayaSetu — AI-Powered Indian Legal Advisory System",
        "baseline_comparison": baseline,
        "error_analysis": errors,
        "ablation_study": ablation,
        "rag_evaluation": rag_evaluation,
        "dataset_stats": dataset_stats,
    }

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, "w") as f:
        json.dump(results, f, indent=2, default=str)

    size_kb = os.path.getsize(OUTPUT_PATH) // 1024
    print(f"\n{'='*60}")
    print(f"  Done! Results saved to: {OUTPUT_PATH}")
    print(f"  File size: {size_kb} KB")
    print(f"\n  Summary:")
    for m in baseline:
        print(f"    {m['model_name']:22s}  CV={m['cv_mean']:.3f}±{m['cv_std']:.3f}  Test={m['test_accuracy']:.3f}")
    print(f"    Error cases found:   {len(errors)}")
    print(f"    RAG queries eval'd:  {len(rag_evaluation)}")
    print(f"{'='*60}\n")


if __name__ == "__main__":
    main()
