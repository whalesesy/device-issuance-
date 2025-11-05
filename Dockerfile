FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

WORKDIR /app

# Install system dependencies needed for some Python packages (psycopg2)
RUN apt-get update \
    && apt-get install -y build-essential libpq-dev gcc curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt /app/requirements.txt
RUN pip install --upgrade pip && pip install -r /app/requirements.txt

# Copy project
COPY . /app/

# Collect static files
ENV PORT 8000
RUN python manage.py collectstatic --noinput || true

# Run database migrations and start Gunicorn on container start
CMD ["bash", "-lc", "python manage.py migrate --noinput && gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 3"]
