"""Support-only entry point used by the installed Windows launcher."""
import asyncio
import logging
from support_only import main

if __name__ == "__main__":
    logging.basicConfig(level=logging.WARNING, format="%(asctime)s %(levelname)s %(message)s")
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
    except Exception as error:
        logging.error("Support stopped: %s", type(error).__name__)
        raise SystemExit(1) from None
