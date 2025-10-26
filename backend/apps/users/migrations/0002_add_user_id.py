# Generated manually for adding user_id field

from django.db import migrations, models
import time


def generate_user_ids(apps, schema_editor):
    User = apps.get_model('users', 'User')
    for user in User.objects.filter(user_id__isnull=True):
        user.user_id = f"USR-{str(int(time.time() * 1000))[-8:]}"
        user.save()


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='user_id',
            field=models.CharField(blank=True, max_length=20, unique=True, null=True),
        ),
        migrations.RunPython(generate_user_ids),
        migrations.AlterField(
            model_name='user',
            name='user_id',
            field=models.CharField(blank=True, max_length=20, unique=True),
        ),
    ]
