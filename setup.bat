@echo off
echo Setting up ICT Ticketing System...

:: Activate virtual environment
call venv\Scripts\activate

:: Install dependencies
pip install django djangorestframework django-cors-headers djangorestframework-simplejwt python-decouple django-filter

:: Create folder structure
mkdir config
mkdir apps

:: Create requirements.txt
echo Django==4.2.7 > requirements.txt
echo djangorestframework==3.14.0 >> requirements.txt
echo django-cors-headers==4.3.1 >> requirements.txt
echo djangorestframework-simplejwt==5.3.0 >> requirements.txt
echo python-decouple==3.8 >> requirements.txt
echo django-filter==23.3 >> requirements.txt

:: Create .env
echo DEBUG=True > .env
echo SECRET_KEY=your-super-secret-key-here-change-in-production-12345 >> .env
echo ALLOWED_HOSTS=localhost,127.0.0.1 >> .env

echo Setup complete!
echo Run these commands next:
echo python manage.py migrate
echo python manage.py createsuperuser
echo python manage.py runserver