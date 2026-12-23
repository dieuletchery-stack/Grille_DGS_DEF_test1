# Base de données MariaDB (même moteur que XAMPP) pour la plateforme DGS / DEF sur Render
FROM mariadb:10.11
COPY dgs.cnf /etc/mysql/conf.d/dgs.cnf
# Les données vont dans un sous-dossier du disque Render (le disque contient déjà « lost+found »)
CMD ["mariadbd", "--datadir=/var/lib/mysql/donnees"]
