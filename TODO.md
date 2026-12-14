# Research backlog

- Evaluate whether MSP-Podcast improves the model's performance on customer service calls.
- Assess whether tree-based feature importance is practical for the high-dimensional feature vectors.

## Pretraining commands

Inspect the configuration before starting training.

```sh
python main.py --stage pretraining --pretraining-config config/default_v2_pretraining.json --print-config
```

Start pretraining with the same configuration.

```sh
python main.py --stage pretraining --pretraining-config config/default_v2_pretraining.json
```

