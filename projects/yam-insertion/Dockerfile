FROM python:3.12-slim@sha256:a6e34c598f2467ed0e9a8d349809fcd8b5c603269512df273a0bb1784edc11b1
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 MPLCONFIGDIR=/tmp/matplotlib
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/*
COPY requirements.lock /tmp/requirements.lock
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch==2.7.1+cpu --no-deps \
    && sed '/^torch==/d' /tmp/requirements.lock > /tmp/pypi-requirements.lock \
    && pip install --no-cache-dir -r /tmp/pypi-requirements.lock
WORKDIR /repo/projects/yam-insertion
CMD ["python", "-m", "tools.test_physics"]
